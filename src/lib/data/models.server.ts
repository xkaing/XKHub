import 'server-only'
import { createClient } from '@/lib/supabase/server'
import type { ModelChartData } from './model-chart-types'

export async function getModelChartData(): Promise<ModelChartData> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('public_model_chart_data')
  if (error) throw new Error('暂时无法加载模型统计，请稍后刷新。')
  return data as ModelChartData
}
