'use client'

import { forwardRef, useEffect, useMemo, useState } from 'react'
import type React from 'react'
import Image from 'next/image'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, Edit, ImagePlus, Loader2, Plus, RefreshCw } from 'lucide-react'

import { AnimatedNumber } from '@/components/animated-number'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { DatePicker } from '@/components/ui/date-picker'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { createClient } from '@/lib/supabase/client'
import { getModelSummary, isValidProductUrl, normalizeModelSeries } from '@/lib/data/models'
import { cn } from '@/lib/utils'
import type { CurrencyCode, ModelItem, ModelItemStatus } from '@/types'

type ModelItemRow = {
  id: string
  name: string
  brand: string
  ip: string | null
  universe: string | null
  series: string | null
  faction: string | null
  character_name: string | null
  image_url: string | null
  storage_path: string | null
  purchase_date: string | null
  original_price: number | string | null
  purchase_price: number | string | null
  currency: CurrencyCode | null
  purchase_platform: string | null
  seller: string | null
  product_url: string | null
  order_no: string | null
  status: string | null
  tags: string[] | null
  note: string | null
  created_at: string
  updated_at: string
}

type ModelFormState = {
  name: string
  ip: string
  universe: string
  series: string
  faction: string
  characterName: string
  imageUrl: string
  storagePath: string
  purchaseDate: string
  originalPrice: string
  purchasePrice: string
  currency: CurrencyCode
  purchasePlatform: string
  seller: string
  productUrl: string
  orderNo: string
  status: ModelItemStatus
}

type SortKey = 'price' | 'status' | 'purchaseDate'
type SortDirection = 'asc' | 'desc'
type FilterState = {
  series: string[]
  faction: string[]
  characterName: string[]
}

type ProtectedAction =
  | { type: 'create' }
  | { type: 'edit'; item: ModelItem }
  | { type: 'status'; item: ModelItem; status: ModelItemStatus }


const emptyForm: ModelFormState = {
  name: '',
  ip: 'Warhammer',
  universe: '',
  series: 'WARHAMMER 40,000',
  faction: '',
  characterName: '',
  imageUrl: '',
  storagePath: '',
  purchaseDate: new Date().toISOString().slice(0, 10),
  originalPrice: '',
  purchasePrice: '',
  currency: 'CNY',
  purchasePlatform: '',
  seller: '暗源旗舰店',
  productUrl: '',
  orderNo: '',
  status: 'preorder',
}

const statusMeta: Record<
  ModelItemStatus,
  {
    label: string
    toneClassName: string
  }
> = {
  owned: {
    label: '入库',
    toneClassName: 'text-emerald-600 dark:text-emerald-400',
  },
  gifted: {
    label: '赠送',
    toneClassName: 'text-muted-foreground',
  },
  preorder: {
    label: '预购',
    toneClassName: 'text-destructive',
  },
}

const statusOptions: Array<{ value: ModelItemStatus; label: string; className: string }> = [
  { value: 'preorder', label: statusMeta.preorder.label, className: statusMeta.preorder.toneClassName },
  { value: 'owned', label: statusMeta.owned.label, className: statusMeta.owned.toneClassName },
  { value: 'gifted', label: statusMeta.gifted.label, className: statusMeta.gifted.toneClassName },
]

const seriesOptions = ['WARHAMMER 40,000', 'THE HORUS HERESY', 'SPACE MARINE 2', 'SECRET LEVEL']
const sellerOptions = ['暗源旗舰店', '暗源线下店', '会展展台']
const characterRoleOptions = ['连长', '战团长', '基因原体', '战团领袖', '连队领袖']

const factionGroups = [
  {
    label: '帝国',
    options: [
      '第一军团 暗黑天使',
      '第五军团 白色伤疤',
      '第六军团 太空野狼',
      '第七军团 帝国之拳',
      '第九军团 圣血天使',
      '第十军团 钢铁之手',
      '第十三军团 极限战士',
      '第十八军团 火蜥蜴',
      '第十九军团 暗鸦守卫',
      '星界军',
      '禁军',
      '修女',
      '黑色圣堂',
      '灰骑士',
    ],
  },
  {
    label: '混沌',
    options: [
      '第三军团 帝皇之子',
      '第四军团 钢铁勇士',
      '第八军团 暗夜领主',
      '第十二军团 吞世者',
      '第十四军团 死亡守卫',
      '第十五军团 千子',
      '第十六军团 荷鲁斯之子',
      '第十七军团 怀言者',
      '第二十军团 阿尔法军团',
      '黑色军团',
    ],
  },
]

const bucketName = process.env.NEXT_PUBLIC_SUPABASE_MODEL_IMAGES_BUCKET || 'model-images'

function toNumber(value: number | string | null | undefined) {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function toText(value: string | null | undefined) {
  const normalized = value?.trim()
  return normalized ? normalized : null
}

function formatFaction(value: string | null) {
  if (!value) return null
  return value
    .replace(/\s+Dark Angels$/, '')
    .replace(/\s+White Scars$/, '')
    .replace(/\s+Space Wolves$/, '')
    .replace(/\s+Imperial Fists$/, '')
    .replace(/\s+Blood Angels$/, '')
    .replace(/\s+Iron Hands$/, '')
    .replace(/\s+Ultramarines$/, '')
    .replace(/\s+Salamanders$/, '')
    .replace(/\s+Raven Guard$/, '')
    .replace(/\s+Emperor's Children$/, '')
    .replace(/\s+Iron Warriors$/, '')
    .replace(/\s+Night Lords$/, '')
    .replace(/\s+World Eaters$/, '')
    .replace(/\s+Death Guard$/, '')
    .replace(/\s+Thousand Sons$/, '')
    .replace(/\s+Sons of Horus$/, '')
    .replace(/\s+Word Bearers$/, '')
    .replace(/\s+Alpha Legion$/, '')
}

function formatSeries(value: string | null) {
  return normalizeModelSeries(value)
}

function fromRow(row: ModelItemRow): ModelItem {
  return {
    id: row.id,
    name: row.name,
    brand: row.brand,
    ip: row.ip,
    universe: row.universe,
    series: formatSeries(row.series),
    faction: formatFaction(row.faction),
    characterName: row.character_name,
    imageUrl: row.image_url,
    storagePath: row.storage_path,
    purchaseDate: row.purchase_date,
    originalPrice: toNumber(row.original_price),
    purchasePrice: toNumber(row.purchase_price),
    currency: row.currency ?? 'CNY',
    purchasePlatform: row.purchase_platform,
    seller: row.seller,
    productUrl: row.product_url ?? null,
    orderNo: row.order_no,
    status: normalizeStatus(row.status),
    tags: row.tags ?? [],
    note: row.note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function formFromItem(item: ModelItem): ModelFormState {
  return {
    name: item.name,
    ip: item.ip ?? '',
    universe: item.universe ?? '',
    series: normalizeModelSeries(item.series) ?? '',
    faction: item.faction ?? '',
    characterName: item.characterName ?? '',
    imageUrl: item.imageUrl ?? '',
    storagePath: item.storagePath ?? '',
    purchaseDate: item.purchaseDate ?? '',
    originalPrice: item.originalPrice?.toString() ?? '',
    purchasePrice: item.purchasePrice?.toString() ?? '',
    currency: item.currency,
    purchasePlatform: item.purchasePlatform ?? '',
    seller: item.seller ?? '',
    productUrl: item.productUrl ?? '',
    orderNo: item.orderNo ?? '',
    status: item.status,
  }
}

function sanitizeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, '-').replace(/-+/g, '-')
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error) return error.message
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message
    if (typeof message === 'string') return message
  }
  return fallback
}

function getStatusRank(status: ModelItemStatus) {
  return statusOptions.findIndex((option) => option.value === status)
}

function normalizeStatus(status: string | null | undefined): ModelItemStatus {
  if (status === 'gifted') return 'gifted'
  if (status === 'preorder' || status === 'shipped' || status === 'wishlist') return 'preorder'
  return 'owned'
}

function uniqueOptions(values: Array<string | null>) {
  return Array.from(new Set(values.filter((value): value is string => Boolean(value))))
}

export function ModelItemsManager() {
  const [items, setItems] = useState<ModelItem[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<ModelItem | null>(null)
  const [previewItem, setPreviewItem] = useState<ModelItem | null>(null)
  const [sort, setSort] = useState<{ key: SortKey; direction: SortDirection } | null>(null)
  const [filters, setFilters] = useState<FilterState>({
    series: [],
    faction: [],
    characterName: [],
  })
  const [form, setForm] = useState<ModelFormState>(emptyForm)

  const summary = useMemo(() => getModelSummary(items), [items])
  const seriesFilterOptions = useMemo(
    () => uniqueOptions([...seriesOptions, ...items.map((item) => normalizeModelSeries(item.series))]),
    [items]
  )
  const characterFilterOptions = useMemo(
    () => uniqueOptions([...characterRoleOptions, ...items.map((item) => item.characterName)]),
    [items]
  )
  const filteredItems = useMemo(
    () =>
      items.filter((item) => {
        const matchesSeries = filters.series.length === 0 || (item.series ? filters.series.includes(normalizeModelSeries(item.series) ?? '') : false)
        const matchesFaction = filters.faction.length === 0 || (item.faction ? filters.faction.includes(item.faction) : false)
        const matchesCharacter =
          filters.characterName.length === 0 || (item.characterName ? filters.characterName.includes(item.characterName) : false)

        return matchesSeries && matchesFaction && matchesCharacter
      }),
    [filters, items]
  )
  const sortedItems = useMemo(() => {
    if (!sort) return filteredItems

    return [...filteredItems].sort((first, second) => {
      let result: number

      if (sort.key === 'price') {
        const firstPrice = first.purchasePrice
        const secondPrice = second.purchasePrice
        const firstMissing = firstPrice === null
        const secondMissing = secondPrice === null

        if (firstMissing && secondMissing) return 0
        if (firstMissing) return 1
        if (secondMissing) return -1
        result = firstPrice - secondPrice
      } else if (sort.key === 'purchaseDate') {
        const firstDate = first.purchaseDate ? new Date(first.purchaseDate).getTime() : null
        const secondDate = second.purchaseDate ? new Date(second.purchaseDate).getTime() : null
        const firstMissing = firstDate === null || Number.isNaN(firstDate)
        const secondMissing = secondDate === null || Number.isNaN(secondDate)

        if (firstMissing && secondMissing) return 0
        if (firstMissing) return 1
        if (secondMissing) return -1
        result = firstDate - secondDate
      } else {
        result = getStatusRank(first.status) - getStatusRank(second.status)
      }

      return sort.direction === 'asc' ? result : -result
    })
  }, [filteredItems, sort])

  const updateForm = <K extends keyof ModelFormState>(key: K, value: ModelFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
  }

  const toggleSort = (key: SortKey) => {
    setSort((current) => {
      if (current?.key !== key) return { key, direction: 'asc' }
      return { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
    })
  }

  const updateFilter = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    setFilters((current) => ({ ...current, [key]: value }))
  }

  const toggleFilter = <K extends keyof FilterState>(key: K, option: string) => {
    setFilters((current) => {
      const selected = current[key]
      const next = selected.includes(option) ? selected.filter((value) => value !== option) : [...selected, option]
      return { ...current, [key]: next }
    })
  }

  const fetchItems = async () => {
    setLoading(true)
    setError(null)

    try {
      const supabase = createClient()
      // 列表页直接读取 Supabase，确保后台展示的是数据库里的真实记录。
      const { data, error: queryError } = await supabase
        .from('model_items')
        .select('*')
        .order('purchase_date', { ascending: false })
        .order('created_at', { ascending: false })

      if (queryError) throw queryError
      setItems(((data ?? []) as ModelItemRow[]).map(fromRow))
    } catch (err) {
      const message = getErrorMessage(err, '读取模型数据失败')
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchItems()
  }, [])

  const openCreateDialog = () => {
    setError(null)
    setEditingItem(null)
    setForm({ ...emptyForm, purchaseDate: new Date().toISOString().slice(0, 10) })
    setDialogOpen(true)
  }

  const openEditDialog = (item: ModelItem) => {
    setError(null)
    setEditingItem(item)
    setForm(formFromItem(item))
    setDialogOpen(true)
  }

  const updateItemStatus = async (item: ModelItem, status: ModelItemStatus) => {
    if (item.status === status || updatingStatusId) return
    setUpdatingStatusId(item.id)
    setError(null)
    try {
      const supabase = createClient()
      const { data, error: updateError } = await supabase.from('model_items')
        .update({ status }).eq('id', item.id).select('*').single()
      if (updateError) throw updateError
      const updated = fromRow(data as ModelItemRow)
      setItems((current) => current.map((entry) => entry.id === item.id ? updated : entry))
    } catch (err) {
      setError(getErrorMessage(err, '更新状态失败，请重试'))
    } finally {
      setUpdatingStatusId(null)
    }
  }

  const runProtectedAction = (action: ProtectedAction) => {
    if (action.type === 'create') openCreateDialog()
    else if (action.type === 'edit') openEditDialog(action.item)
    else void updateItemStatus(action.item, action.status)
  }

  const uploadImage = async (file: File) => {
    setUploading(true)
    setError(null)

    try {
      const supabase = createClient()
      const path = `models/${new Date().getFullYear()}/${crypto.randomUUID()}-${sanitizeFileName(file.name)}`
      // 图片先进入 Storage，再把公开 URL 和存储路径写入模型记录。
      const { error: uploadError } = await supabase.storage.from(bucketName).upload(path, file, {
        cacheControl: '3600',
        upsert: false,
      })

      if (uploadError) throw uploadError

      const {
        data: { publicUrl },
      } = supabase.storage.from(bucketName).getPublicUrl(path)

      updateForm('imageUrl', publicUrl)
      updateForm('storagePath', path)
    } catch (err) {
      const message = getErrorMessage(err, '图片上传失败')
      setError(message)
    } finally {
      setUploading(false)
    }
  }

  const saveItem = async () => {
    if (!form.name.trim()) {
      setError('请输入模型名称')
      return
    }

    if (!isValidProductUrl(form.productUrl)) {
      setError('商品地址请输入完整的 http:// 或 https:// 链接')
      return
    }

    setSaving(true)
    setError(null)

    const payload = {
      name: form.name.trim(),
      ip: toText(form.ip),
      universe: toText(form.universe),
      series: toText(form.series),
      faction: toText(form.faction),
      character_name: toText(form.characterName),
      image_url: toText(form.imageUrl),
      storage_path: toText(form.storagePath),
      purchase_date: toText(form.purchaseDate),
      original_price: toNumber(form.originalPrice),
      purchase_price: toNumber(form.purchasePrice),
      currency: form.currency,
      purchase_platform: toText(form.purchasePlatform),
      seller: toText(form.seller),
      product_url: toText(form.productUrl),
      order_no: toText(form.orderNo),
      status: form.status,
    }

    try {
      const supabase = createClient()
      // 新增和编辑共用同一个 payload，减少两个表单路径的数据差异。
      const response = editingItem
        ? await supabase.from('model_items').update(payload).eq('id', editingItem.id)
        : await supabase.from('model_items').insert(payload)

      if (response.error) throw response.error

      setDialogOpen(false)
      await fetchItems()
    } catch (err) {
      const message = getErrorMessage(err, '保存模型失败')
      setError(message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {loading ? (
        <ModelSummarySkeleton />
      ) : (
        <div className="grid gap-4 xl:grid-cols-3">
          <SummaryCard title="模型数量">
            <SummaryStat label="总数" value={summary.totalCount} />
            <SummaryStat label={statusMeta.owned.label} value={summary.ownedCount} toneClassName={statusMeta.owned.toneClassName} />
            <SummaryStat label={statusMeta.preorder.label} value={summary.preorderCount} toneClassName={statusMeta.preorder.toneClassName} />
            <SummaryStat label={statusMeta.gifted.label} value={summary.giftedCount} toneClassName={statusMeta.gifted.toneClassName} />
          </SummaryCard>
          <SummaryCard title="金额总览">
            <SummaryStat label="原价" value={summary.totalOriginal} formatValue={formatCurrency} />
            <SummaryStat label="实付" value={summary.totalPaid} formatValue={formatCurrency} toneClassName={statusMeta.owned.toneClassName} />
            <SummaryStat label="预付款" value={summary.totalPrepaid} formatValue={formatCurrency} toneClassName={statusMeta.preorder.toneClassName} />
            <SummaryStat label="优惠" value={summary.totalDiscount} formatValue={formatCurrency} toneClassName={statusMeta.gifted.toneClassName} />
          </SummaryCard>
          <SummaryCard title="模型系列">
            <div className="col-span-2 flex flex-col gap-3">
              {summary.seriesCounts.length > 0 ? (
                summary.seriesCounts.map((series) => (
                  <div
                    key={series.name}
                    className="flex items-center justify-between gap-4 text-base font-medium text-foreground"
                  >
                    <span className="truncate">{series.name}</span>
                    <span className="shrink-0 font-semibold tabular-nums">{series.count}</span>
                  </div>
                ))
              ) : (
                <div className="text-sm text-muted-foreground">暂无系列数据</div>
              )}
            </div>
          </SummaryCard>
        </div>
      )}

      {error ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      <Card>
        <CardHeader className="gap-3">
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <CardTitle>模型列表</CardTitle>
            <div className="flex flex-wrap items-start gap-2 md:justify-end">
              <Button variant="outline" onClick={fetchItems} disabled={loading}>
                <RefreshCw className="mr-2 size-4" />
                刷新
              </Button>
              <Button onClick={() => runProtectedAction({ type: 'create' })}>
                <Plus className="mr-2 size-4" />
                新增模型
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <ModelTableSkeleton />
          ) : items.length === 0 ? (
            <div className="flex min-h-48 flex-col items-center justify-center rounded-lg border border-dashed text-center">
              <div className="text-base font-medium">还没有模型记录</div>
              <p className="mt-2 text-sm text-muted-foreground">先新增一条模型数据，之后所有展示和统计都会来自 Supabase。</p>
              <Button className="mt-4" onClick={() => runProtectedAction({ type: 'create' })}>
                <Plus className="mr-2 size-4" />
                新增模型
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-3 md:grid-cols-3">
                <MultiFilterSelect
                  label="系列"
                  value={filters.series}
                  onClear={() => updateFilter('series', [])}
                  onToggle={(value) => toggleFilter('series', value)}
                  options={seriesFilterOptions}
                  allLabel="全部系列"
                />
                <Field label="阵营">
                  <FactionSelect value={filters.faction} onChange={(value) => updateFilter('faction', value)} multiple />
                </Field>
                <MultiFilterSelect
                  label="角色"
                  value={filters.characterName}
                  onClear={() => updateFilter('characterName', [])}
                  onToggle={(value) => toggleFilter('characterName', value)}
                  options={characterFilterOptions}
                  allLabel="全部角色"
                />
              </div>

              {sortedItems.length === 0 ? (
                <div className="flex min-h-48 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground">
                  没有符合条件的模型
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>模型</TableHead>
                      <TableHead>系列</TableHead>
                      <TableHead>
                        <SortHeaderButton
                          active={sort?.key === 'purchaseDate'}
                          direction={sort?.direction}
                          onClick={() => toggleSort('purchaseDate')}
                        >
                          购买
                        </SortHeaderButton>
                      </TableHead>
                      <TableHead className="w-22 text-right">
                        <SortHeaderButton
                          active={sort?.key === 'price'}
                          direction={sort?.direction}
                          align="right"
                          onClick={() => toggleSort('price')}
                        >
                          价格
                        </SortHeaderButton>
                      </TableHead>
                      <TableHead className="w-22 text-right">优惠</TableHead>
                      <TableHead className="w-22 text-right">
                        <SortHeaderButton
                          active={sort?.key === 'status'}
                          direction={sort?.direction}
                          align="right"
                          onClick={() => toggleSort('status')}
                        >
                          状态
                        </SortHeaderButton>
                      </TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedItems.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <div className="flex min-w-56 items-center gap-3">
                            <div className="relative size-14 shrink-0 overflow-hidden rounded-md border bg-muted">
                              {item.imageUrl ? (
                                <button
                                  type="button"
                                  className="relative block size-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                  onClick={() => setPreviewItem(item)}
                                  title="预览图片"
                                >
                                  <Image src={item.imageUrl} alt={item.name} fill className="object-cover" sizes="56px" />
                                </button>
                              ) : (
                                <div className="flex size-full items-center justify-center text-muted-foreground">
                                  <ImagePlus className="size-5" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="font-medium">{item.name}</div>
                              <div className="mt-1 text-xs text-muted-foreground">
                                {[item.faction, item.characterName].filter(Boolean).join(' / ') || '-'}
                              </div>
                              {item.productUrl && isValidProductUrl(item.productUrl) ? (
                                <a href={item.productUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-primary underline underline-offset-4">商品地址</a>
                              ) : null}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          <div>{normalizeModelSeries(item.series) || '-'}</div>
                        </TableCell>
                        <TableCell className="w-36 text-sm text-muted-foreground">
                          <div>{item.purchaseDate || '-'}</div>
                          <div>{item.seller}</div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right">
                          <div className="font-medium">
                            {item.purchasePrice === null ? '-' : `¥${item.purchasePrice.toLocaleString('zh-CN')}`}
                          </div>
                          <div className="whitespace-nowrap text-xs text-muted-foreground">
                            原价 {item.originalPrice === null ? '-' : `¥${item.originalPrice.toLocaleString('zh-CN')}`}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right">
                          {item.originalPrice === null || item.purchasePrice === null
                            ? '-'
                            : `¥${(item.originalPrice - item.purchasePrice).toLocaleString('zh-CN')}`}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-2" aria-busy={updatingStatusId === item.id}>
                            {updatingStatusId === item.id ? <Loader2 aria-label="正在保存状态" className="size-4 animate-spin" /> : null}
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className={cn('gap-1.5', statusMeta[item.status].toneClassName)} aria-label={`${item.name}的状态：${statusMeta[item.status].label}`} disabled={updatingStatusId !== null}>
                                  <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                                  {statusMeta[item.status].label}
                                  <ChevronDown className="size-3.5" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuRadioGroup value={item.status} onValueChange={(value) => runProtectedAction({ type: 'status', item, status: value as ModelItemStatus })}>
                                  {statusOptions.map((option) => (
                                    <DropdownMenuRadioItem key={option.value} value={option.value} className={option.className}>
                                      {option.label}
                                    </DropdownMenuRadioItem>
                                  ))}
                                </DropdownMenuRadioGroup>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button variant="outline" size="icon" onClick={() => runProtectedAction({ type: 'edit', item })} title="编辑">
                              <Edit className="size-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingItem ? '编辑模型' : '新增模型'}</DialogTitle>
            <DialogDescription>记录战锤模型的系列、阵营和购买信息。</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 md:grid-cols-2">
            <Field label="名称" required>
              <Input value={form.name} onChange={(event) => updateForm('name', event.target.value)} placeholder="模型名称" />
            </Field>
            <Field label="系列">
              <Select value={form.series} onChange={(value) => updateForm('series', value)} options={seriesOptions} />
            </Field>
            <Field label="阵营">
              <FactionSelect value={form.faction ? [form.faction] : []} onChange={(value) => updateForm('faction', value[0] ?? '')} />
            </Field>
            <Field label="角色/单位">
              <OptionalSelect
                value={form.characterName}
                onChange={(value) => updateForm('characterName', value)}
                options={characterRoleOptions}
                placeholder="不选择"
              />
            </Field>
            <Field label="状态">
              <OptionSelect value={form.status} onChange={(value) => updateForm('status', value as ModelItemStatus)} options={statusOptions} label="模型状态" />
            </Field>
            <Field label="购买日期">
              <DatePicker value={form.purchaseDate} onChange={(value) => updateForm('purchaseDate', value)} />
            </Field>
            <Field label="原价">
              <Input type="number" value={form.originalPrice} onChange={(event) => updateForm('originalPrice', event.target.value)} placeholder="269" />
            </Field>
            <Field label="实付">
              <Input type="number" value={form.purchasePrice} onChange={(event) => updateForm('purchasePrice', event.target.value)} placeholder="199" />
            </Field>
            <Field label="卖家">
              <Select value={form.seller} onChange={(value) => updateForm('seller', value)} options={sellerOptions} />
            </Field>
            <div className="md:col-span-2">
              <Field label="商品地址">
                <Input aria-label="商品地址" type="url" value={form.productUrl} onChange={(event) => updateForm('productUrl', event.target.value)} placeholder="https://…（选填）" />
              </Field>
            </div>
            <div className="md:col-span-2">
              <Field label="图片">
                <div className="grid gap-3 md:grid-cols-[120px_1fr]">
                  <div className="relative size-28 overflow-hidden rounded-md border bg-muted">
                    {form.imageUrl ? (
                      <Image src={form.imageUrl} alt="模型图片预览" fill className="object-cover" sizes="112px" />
                    ) : (
                      <div className="flex size-full items-center justify-center text-muted-foreground">
                        <ImagePlus className="size-6" />
                      </div>
                    )}
                  </div>
                  <div className="space-y-3">
                    <Input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={(event) => {
                        const file = event.target.files?.[0]
                        if (file) uploadImage(file)
                      }}
                      disabled={uploading}
                    />
                    <Input value={form.imageUrl} onChange={(event) => updateForm('imageUrl', event.target.value)} placeholder="图片 URL" />
                    {uploading ? (
                      <div className="flex items-center text-sm text-muted-foreground">
                        <Loader2 className="mr-2 size-4 animate-spin" />
                        正在上传到 Supabase Storage
                      </div>
                    ) : null}
                  </div>
                </div>
              </Field>
            </div>
          </div>

          {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving || uploading}>
              取消
            </Button>
            <Button onClick={saveItem} disabled={saving || uploading}>
              {saving ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(previewItem)} onOpenChange={(open) => (!open ? setPreviewItem(null) : null)}>
        <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{previewItem?.name ?? '图片预览'}</DialogTitle>
          </DialogHeader>
          {previewItem?.imageUrl ? (
            <div className="relative min-h-[60vh] overflow-hidden rounded-md border bg-muted">
              <Image src={previewItem.imageUrl} alt={previewItem.name} fill className="object-contain" sizes="90vw" />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function SummaryCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4">
          {children}
        </div>
      </CardContent>
    </Card>
  )
}

function SummaryStat({
  label,
  value,
  toneClassName,
  formatValue,
}: {
  label: string
  value: number
  toneClassName?: string
  formatValue?: (value: number) => string
}) {
  return (
    <div>
      <AnimatedNumber className={cn('text-2xl font-semibold tabular-nums', toneClassName)} value={value} formatValue={formatValue} />
      <div className={cn('mt-1 text-sm text-muted-foreground', toneClassName)}>{label}</div>
    </div>
  )
}

function ModelSummarySkeleton() {
  return (
    <div className="grid gap-4 xl:grid-cols-3" aria-label="模型统计加载中">
      {Array.from({ length: 3 }).map((_, cardIndex) => (
        <Card key={cardIndex}>
          <CardHeader className="pb-3">
            <Skeleton className="h-4 w-20" />
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              {Array.from({ length: 4 }).map((__, statIndex) => (
                <div key={statIndex} className={cardIndex === 2 ? 'col-span-2 flex items-center justify-between gap-4' : undefined}>
                  <Skeleton className={cn('h-7', cardIndex === 2 ? 'w-36' : 'w-20')} />
                  {cardIndex === 2 ? <Skeleton className="h-7 w-8" /> : <Skeleton className="mt-2 h-4 w-14" />}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function ModelTableSkeleton() {
  return (
    <div className="space-y-4" aria-label="模型列表加载中">
      <div className="grid gap-3 md:grid-cols-3">
        <FilterSkeleton />
        <FilterSkeleton />
        <FilterSkeleton />
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>模型</TableHead>
            <TableHead>系列</TableHead>
            <TableHead>购买</TableHead>
            <TableHead className="w-22 text-right">价格</TableHead>
            <TableHead className="w-22 text-right">优惠</TableHead>
            <TableHead className="w-22 text-right">状态</TableHead>
            <TableHead className="w-20 text-right">操作</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.from({ length: 6 }).map((_, index) => (
            <TableRow key={index}>
              <TableCell>
                <div className="flex items-center gap-3">
                  <Skeleton className="h-14 w-14 rounded-md" />
                  <div className="space-y-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-3 w-36" /></div>
                </div>
              </TableCell>
              <TableCell>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-24" />
                </div>
              </TableCell>
              <TableCell>
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </TableCell>
              <TableCell>
                <Skeleton className="ml-auto h-4 w-16" />
              </TableCell>
              <TableCell>
                <Skeleton className="ml-auto h-4 w-14" />
              </TableCell>
              <TableCell>
                <Skeleton className="ml-auto h-6 w-14" />
              </TableCell>
              <TableCell>
                <Skeleton className="ml-auto h-8 w-8" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

function FilterSkeleton() {
  return (
    <div className="space-y-2">
      <Skeleton className="h-4 w-12" />
      <Skeleton className="h-10 w-full" />
    </div>
  )
}

function formatCurrency(value: number) {
  return `¥${Math.max(0, value).toLocaleString('zh-CN', { maximumFractionDigits: 2 })}`
}

function SortHeaderButton({
  active,
  direction,
  align = 'left',
  onClick,
  children,
}: {
  active: boolean
  direction?: SortDirection
  align?: 'left' | 'right'
  onClick: () => void
  children: React.ReactNode
}) {
  const Icon = active ? (direction === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown

  return (
    <button
      type="button"
      className={`inline-flex w-full items-center gap-1 whitespace-nowrap text-sm font-medium text-muted-foreground transition-colors hover:text-foreground ${align === 'right' ? 'justify-end' : 'justify-start'
        }`}
      onClick={onClick}
    >
      {children}
      <Icon className="size-3.5" />
    </button>
  )
}

function MultiFilterSelect({
  label,
  value,
  onClear,
  onToggle,
  options,
  allLabel,
}: {
  label: string
  value: string[]
  onClear: () => void
  onToggle: (value: string) => void
  options: string[]
  allLabel: string
}) {
  const displayText = value.length === 0 ? allLabel : value.length === 1 ? value[0] : `已选 ${value.length} 项`
  const optionGroups = [{ label: '', options }]

  return (
    <div className="space-y-2 text-sm font-medium">
      <div>{label}</div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" className="w-full justify-between px-3 font-normal">
            <span className="truncate">{displayText}</span>
            <ChevronDown className="ml-2 size-4 shrink-0 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-64" align="start">
          <DropdownMenuItem onClick={onClear}>{allLabel}</DropdownMenuItem>
          <DropdownMenuSeparator />
          {optionGroups.map((group, groupIndex) => (
            <div key={group.label || groupIndex}>
              {group.label ? <DropdownMenuLabel>{group.label}</DropdownMenuLabel> : null}
              {group.options.map((option) => (
                <DropdownMenuCheckboxItem
                  key={option}
                  checked={value.includes(option)}
                  onCheckedChange={() => onToggle(option)}
                  onSelect={(event) => event.preventDefault()}
                >
                  {option}
                </DropdownMenuCheckboxItem>
              ))}
              {groupIndex < optionGroups.length - 1 ? <DropdownMenuSeparator /> : null}
            </div>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

function Field({
  label,
  required,
  children,
}: {
  label: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="space-y-2">
      <Label>
        {label}
        {required ? <span className="ml-1 text-destructive">*</span> : null}
      </Label>
      {children}
    </div>
  )
}

function Select({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string
  onChange: (value: string) => void
  options: string[]
  placeholder?: string
}) {
  return (
    <OptionSelect
      value={value}
      onChange={onChange}
      options={options.map((option) => ({ value: option, label: option }))}
      placeholder={placeholder}
    />
  )
}

type SelectOption = {
  value: string
  label: string
  className?: string
}

function SelectTrigger({
  label,
  isPlaceholder,
  className,
  ...props
}: {
  label: string
  isPlaceholder?: boolean
} & React.ComponentProps<typeof Button>, ref: React.ForwardedRef<HTMLButtonElement>) {
  return (
    <Button
      ref={ref}
      type="button"
      variant="outline"
      className={cn('w-full justify-between px-3 font-normal', className)}
      {...props}
    >
      <span className={cn('truncate', isPlaceholder && 'text-muted-foreground')}>{label}</span>
      <ChevronDown className="ml-2 size-4 shrink-0 text-muted-foreground" />
    </Button>
  )
}

const SelectTriggerButton = forwardRef(SelectTrigger)
SelectTriggerButton.displayName = 'SelectTriggerButton'

function OptionSelect({
  value,
  onChange,
  options,
  placeholder,
  label = '选择选项',
  disabled = false,
}: {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  label?: string
  disabled?: boolean
}) {
  const selectedOption = options.find((option) => option.value === value)
  const displayText = selectedOption?.label ?? placeholder ?? '请选择'

  if (options.length <= 3) {
    return (
      <Tabs value={value} onValueChange={onChange}>
        <TabsList className="w-full" aria-label={label}>
          {options.map((option) => (
            <TabsTrigger key={option.value} value={option.value} disabled={disabled} className={cn(option.className, option.className && (option.value === 'owned' ? 'data-active:text-emerald-600 dark:data-active:text-emerald-400' : option.value === 'preorder' ? 'data-active:text-destructive dark:data-active:text-destructive' : 'data-active:text-muted-foreground dark:data-active:text-muted-foreground'))}>{option.label}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SelectTriggerButton label={displayText} isPlaceholder={!selectedOption} disabled={disabled} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {options.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function FactionSelect({ value, onChange, multiple = false }: {
  value: string[]
  onChange: (value: string[]) => void
  multiple?: boolean
}) {
  const placeholder = multiple ? '全部阵营' : '选择阵营'
  const displayText = value.length === 0 ? placeholder : value.length === 1 ? value[0] : `已选 ${value.length} 项`
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SelectTriggerButton label={displayText} isPlaceholder={value.length === 0} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" collisionPadding={16} className="max-h-[min(32rem,var(--radix-dropdown-menu-content-available-height))] w-[580px] max-w-[calc(100vw-2rem)] overflow-y-auto p-3">
        <DropdownMenuItem onSelect={() => onChange([])}>{placeholder}</DropdownMenuItem>
        <div className="grid grid-cols-2 divide-x">
          {factionGroups.map((group) => (
            <div key={group.label} className="min-w-0 px-1 sm:px-2">
              <DropdownMenuLabel className="text-base">{group.label}</DropdownMenuLabel>
              {group.options.map((option) => (
                <DropdownMenuCheckboxItem
                  key={option}
                  className="min-h-10 text-sm tracking-normal"
                  checked={value.includes(option)}
                  onSelect={(event) => { if (multiple) event.preventDefault() }}
                  onCheckedChange={(checked) => onChange(multiple
                    ? checked ? [...value, option] : value.filter((entry) => entry !== option)
                    : checked ? [option] : [])}
                >
                  {option}
                </DropdownMenuCheckboxItem>
              ))}
            </div>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function OptionalSelect({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string
  onChange: (value: string) => void
  options: string[]
  placeholder?: string
}) {
  const optionsWithPlaceholder = [
    { value: '', label: placeholder ?? '不选择' },
    ...options.map((option) => ({ value: option, label: option })),
  ]

  return (
    <OptionSelect
      value={value}
      onChange={onChange}
      options={optionsWithPlaceholder}
      placeholder={placeholder}
    />
  )
}
