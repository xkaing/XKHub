import assert from 'node:assert/strict'
import { test } from 'node:test'
import { safeNext } from '../src/lib/auth/redirect.ts'

test('登录回跳只接受站内路径，拒绝外部地址及认证循环', () => {
  for (const path of ['https://evil.example', '//evil.example', '/\\evil.example', '/\nevil', '/auth/callback', '/login', null]) assert.equal(safeNext(path), '/account')
  assert.equal(safeNext('/models'), '/models')
  assert.equal(safeNext('/games?sort=date'), '/games?sort=date')
})

test('邮件失效提示区分已经验证和需要重新发信的情况', async () => {
  const { authErrorMessage } = await import('../src/lib/auth/errors.ts')
  assert.match(authErrorMessage('otp_expired'), /已使用/)
  assert.match(authErrorMessage('otp_expired'), /直接登录/)
  assert.match(authErrorMessage('callback'), /浏览器/)
  assert.equal(authErrorMessage(null), '')
})
