import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getModelSummary, normalizeModelSeries } from '../src/lib/data/models.ts'

const item = (status, purchasePrice, originalPrice = purchasePrice) => ({ status, purchasePrice, originalPrice, series: 'Warhammer 40,000' })

test('预付款只包含预购，实付包含入库和赠送，优惠不重复计入预付款', () => {
  const summary = getModelSummary([item('preorder', 200, 250), item('owned', 300, 350), item('gifted', 100, 120), item('preorder', null, null)])
  assert.equal(summary.totalPrepaid, 200)
  assert.equal(summary.totalPaid, 400)
  assert.equal(summary.totalOriginal, 720)
  assert.equal(summary.totalDiscount, 120)
})

test('预购转入库后，金额从预付款移入实付，总价和优惠不变', () => {
  const before = getModelSummary([item('preorder', 199.5, 269)])
  const after = getModelSummary([item('owned', 199.5, 269)])
  assert.equal(before.totalPrepaid, after.totalPaid)
  assert.equal(after.totalPrepaid, 0)
  assert.equal(before.totalPaid, 0)
  assert.equal(before.totalDiscount, after.totalDiscount)
})

test('空列表和未登记价格均按零统计', () => {
  for (const rows of [[], [item('preorder', null, null), item('owned', null, null)]]) {
    const summary = getModelSummary(rows)
    assert.equal(summary.totalPaid, 0)
    assert.equal(summary.totalPrepaid, 0)
    assert.equal(summary.totalDiscount, 0)
  }
})

test('系列统一大写并合并历史别名及大小写差异', () => {
  assert.equal(normalizeModelSeries(' warhammer 40k '), 'WARHAMMER 40,000')
  assert.equal(normalizeModelSeries('荷鲁斯之乱'), 'THE HORUS HERESY')
  assert.equal(normalizeModelSeries(null), null)
  const summary = getModelSummary([
    {...item('owned', 100), series: 'Warhammer 40,000'},
    {...item('owned', 100), series: 'WARHAMMER 40,000'},
  ])
  assert.deepEqual(summary.seriesCounts, [{name: 'WARHAMMER 40,000', count: 2}])
})
