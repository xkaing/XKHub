import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isValidProductUrl } from '../src/lib/data/models.ts'

test('商品地址允许留空和完整 HTTP(S) 链接', () => {
  for (const value of ['', '  ', 'https://example.com/item?id=1', ' http://example.com/商品 ']) {
    assert.equal(isValidProductUrl(value), true, value)
  }
})

test('商品地址拒绝无效地址、脚本协议和携带凭据的链接', () => {
  for (const value of ['example.com', '/item/1', 'https://', 'https://example.com/a b', 'javascript:alert(1)', 'data:text/html,test', 'ftp://example.com', 'https://user:secret@example.com']) {
    assert.equal(isValidProductUrl(value), false, value)
  }
})
