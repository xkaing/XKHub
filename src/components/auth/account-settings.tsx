'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

type Passkey = { id: string; friendly_name?: string; created_at: string }

export function AccountSettings({ email, nickname: initialName, isAdmin }: { email: string; nickname: string; isAdmin: boolean }) {
  const [nickname, setNickname] = useState(initialName)
  const [password, setPassword] = useState('')
  const [passkeys, setPasskeys] = useState<Passkey[]>([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const router = useRouter()
  async function loadPasskeys() {
    const { data, error } = await createClient().auth.passkey.list()
    if (error) throw error
    setPasskeys(data ?? [])
  }
  useEffect(() => { void loadPasskeys().catch(() => setMessage('通行密钥暂不可用。邮箱登录仍可使用；正式域名配置完成后即可添加。')) }, [])
  async function run(action: () => Promise<void>, success: string) {
    setBusy(true); setMessage('')
    try { await action(); setMessage(success); router.refresh() }
    catch (error) { setMessage(error instanceof Error ? error.message : '操作失败，请重试。') }
    finally { setBusy(false) }
  }
  return <div className="mx-auto grid w-full max-w-2xl gap-6">
    <Card><CardHeader><CardTitle>账号信息</CardTitle><CardDescription>{isAdmin ? '管理员 · 可管理模型和 PSN 数据' : '普通账号 · 暂无数据管理权限'}</CardDescription></CardHeader><CardContent>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { const { error } = await createClient().auth.updateUser({ data: { nickname: nickname.trim() } }); if (error) throw error }, '昵称已保存。') }}>
        <div className="space-y-2"><Label htmlFor="account-email">邮箱</Label><Input id="account-email" value={email} readOnly /></div>
        <div className="space-y-2"><Label htmlFor="nickname">昵称</Label><Input id="nickname" required maxLength={40} value={nickname} onChange={(e) => setNickname(e.target.value)} /></div>
        <Button disabled={busy} type="submit">保存昵称</Button>
      </form>
    </CardContent></Card>
    <Card><CardHeader><CardTitle>通行密钥</CardTitle><CardDescription>在支持的设备上使用 Touch ID 等系统验证方式登录。请在正式网站添加通行密钥。</CardDescription></CardHeader><CardContent className="space-y-4">
      {passkeys.length ? <ul className="divide-y">{passkeys.map((key) => <li key={key.id} className="flex items-center justify-between gap-4 py-3"><div><div className="text-sm font-medium">{key.friendly_name || '通行密钥'}</div><div className="text-xs text-muted-foreground">添加于 {new Date(key.created_at).toLocaleDateString('zh-CN')}</div></div><Button variant="outline" disabled={busy} onClick={() => void run(async () => { const { error } = await createClient().auth.passkey.delete({ passkeyId: key.id }); if (error) throw error; await loadPasskeys() }, '通行密钥已移除，仍可通过邮箱和密码登录。')}>移除</Button></li>)}</ul> : <p className="text-sm text-muted-foreground">还没有添加通行密钥。</p>}
      <Button variant="outline" disabled={busy} onClick={() => void run(async () => { const { error } = await createClient().auth.registerPasskey(); if (error) throw error; await loadPasskeys() }, '通行密钥已添加，下次可以直接使用。')}>添加通行密钥</Button>
    </CardContent></Card>
    <Card><CardHeader><CardTitle>修改密码</CardTitle><CardDescription>保留邮箱和密码登录，作为通行密钥的备用方式。</CardDescription></CardHeader><CardContent><form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { const { error } = await createClient().auth.updateUser({ password }); if (error) throw error; setPassword('') }, '密码已更新。') }}><Label htmlFor="new-password">新密码</Label><Input id="new-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /><Button type="submit" disabled={busy}>更新密码</Button></form></CardContent></Card>
    {message && <p role="status" className="text-sm break-words">{message}</p>}
  </div>
}
