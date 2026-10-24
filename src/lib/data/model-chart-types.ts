export type ModelChartData = {
  monthly: Array<{ month: string; count: number; amount: number }>
  series: Array<{ name: string; value: number }>
  priceRanges: Array<{ name: string; value: number }>
}
