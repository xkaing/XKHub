import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createRawgCatalog, parseCatalogGames, prepareCatalogQuery, PS5_PLATFORM } from '../src/lib/data/rawg.ts'

const fixture = {
  id: 27,
  name: 'Stellar Blade',
  slug: 'stellar-blade',
  released: '2024-04-25',
  background_image: 'https://media.rawg.io/media/games/cover.jpg',
  platforms: [{ platform: { id: 6 }, released_at: '2025-01-01' }, { platform: { id: 187 }, released_at: '2024-04-26' }],
}

test('中英文别名走相同搜索，异常或超长关键词被拒绝', () => {
  for (const [zh, en] of [['黑神话：悟空', 'Black Myth: Wukong'], ['剑星', 'Stellar Blade']]) {
    assert.equal(prepareCatalogQuery(zh), prepareCatalogQuery(en))
  }
  for (const value of ['?', 'a', 'x'.repeat(73)]) {
    assert.throws(() => prepareCatalogQuery(value), { code: 'query' })
  }
})

test('限定 PS5，通用和 PS5 日期分开，不接受不可信图片', () => {
  const games = parseCatalogGames({ results: [fixture, fixture, { ...fixture, id: 28, platforms: [{ platform: { id: 18 } }] },
    { ...fixture, id: 29, background_image: 'https://other.example/image.png', platforms: [{ platform: { id: 187 } }] }] })
  assert.deepEqual(games.map((game) => game.id), [27, 29])
  assert.equal(games[0].ps5Date, '2024-04-26')
  assert.equal(games[0].gameDate, '2024-04-25')
  assert.equal(games[0].localizedTitle, '剑星')
  assert.equal(games[1].ps5Date, null)
  assert.equal(games[1].coverUrl, null)
  assert.throws(() => parseCatalogGames({ error: 'failed' }), { code: 'upstream' })
})

test('请求只发到 RAWG；服务端复用查询，请求结果不含 Key；详情另取纯文本', async () => {
  const calls = []
  const rawg = createRawgCatalog('fixture-key', async (url) => {
    calls.push(url)
    return Response.json(url.pathname === '/api/games/27'
      ? { ...fixture, description: '<b>HTML</b>', description_raw: 'Plain description' }
      : { results: [fixture] })
  })
  const results = await Promise.all([rawg.search('剑星'), rawg.search('Stellar Blade')])
  assert.deepEqual(results[0], results[1])
  assert.equal(calls.length, 1)
  assert.equal(calls[0].origin, 'https://api.rawg.io')
  assert.equal(calls[0].searchParams.get('platforms'), String(PS5_PLATFORM))
  assert.equal(calls[0].searchParams.get('key'), 'fixture-key')
  assert.ok(!JSON.stringify(results).includes('fixture-key'))
  assert.equal((await rawg.detail('27')).description, 'Plain description')
  await assert.rejects(rawg.detail('../27'), { code: 'not_found' })
  assert.equal(calls.length, 2)
})

test('区分未配置、无结果、上游错误和限流', async () => {
  const noKey = createRawgCatalog(undefined, () => assert.fail('must not fetch'))
  await assert.rejects(noKey.search('test'), { code: 'configuration' })
  let attempts = 0
  const rawg = createRawgCatalog('fixture-key', async () => {
    attempts++
    if (attempts === 1) return Response.json({ results: [] })
    return new Response(null, { status: attempts === 2 ? 503 : 429 })
  })
  assert.deepEqual(await rawg.search('empty'), [])
  await assert.rejects(rawg.search('offline'), { code: 'upstream' })
  await assert.rejects(rawg.search('limit'), { code: 'rate_limit' })
  await assert.rejects(rawg.search('cooldown'), { code: 'rate_limit' })
  assert.equal(attempts, 3)
})
