'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Fingerprint } from 'lucide-react'
import { authErrorMessage } from '@/lib/auth/errors'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

export function LoginForm({ next, callbackError }: { next: string; callbackError: string | null }) {
  const router = useRouter()
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(authErrorMessage(callbackError))

  async function run(action: 'email' | 'passkey' | 'reset' | 'resend') {
    setBusy(true)
    setMessage('')
    try {
      const supabase = createClient()
      const callback = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`
      if (action === 'passkey') {
        const { error } = await supabase.auth.signInWithPasskey()
        if (error) throw error
      } else if (action === 'resend') {
        if (!email.trim()) throw new Error('请先填写注册邮箱。')
        const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim(), options: { emailRedirectTo: callback } })
        if (error) throw error
        setMessage('如果该邮箱仍待验证，新的验证邮件已发送，请使用最新邮件。已验证的账号可以直接登录。')
        return
      } else if (action === 'reset') {
        if (!email.trim()) throw new Error('请先填写邮箱。')
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/auth/callback?next=/account` })
        if (error) throw error
        setMessage('如果该邮箱已注册，你会收到密码重设邮件。')
        return
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: callback } })
        if (error) throw error
        if (!data.session) {
          setMessage('请检查邮箱并完成验证；如果已经注册，请切换到登录或重设密码。')
          return
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
      }
      router.replace(next)
      router.refresh()
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '登录失败，请重试。')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <Tabs value={mode} onValueChange={(value) => { setMode(value); setMessage('') }}>
        <TabsList className="w-full"><TabsTrigger value="login" disabled={busy}>登录</TabsTrigger><TabsTrigger value="signup" disabled={busy}>邮箱注册</TabsTrigger></TabsList>
      </Tabs>
      <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); void run('email') }}>
        <div className="space-y-2"><Label htmlFor="email">邮箱</Label><Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} /></div>
        <div className="space-y-2"><Label htmlFor="password">密码</Label><Input id="password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={mode === 'signup' ? 8 : undefined} required value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy} /></div>
        <Button className="w-full" type="submit" disabled={busy}>{busy ? '处理中…' : mode === 'signup' ? '注册并验证邮箱' : '登录'}</Button>
      </form>
      {mode === 'login' ? <div className="space-y-3">
        <Button variant="outline" className="w-full" disabled={busy} onClick={() => void run('passkey')}><Fingerprint className="size-4" />使用通行密钥登录</Button>
        <p className="text-xs text-muted-foreground">已添加通行密钥？可使用 Touch ID 或设备验证登录。</p>
        <Button variant="link" className="px-0" disabled={busy} onClick={() => void run('reset')}>忘记密码？发送重设邮件</Button>
      </div> : <p className="text-xs text-muted-foreground">注册后可管理个人账号。数据管理权限仅对指定管理员开放。</p>}
      <Button variant="link" className="h-auto px-0 text-sm" disabled={busy} onClick={() => void run('resend')}>未收到验证邮件？重新发送</Button>
      {message ? <p role="status" className="text-sm break-words">{message}</p> : null}
    </div>
  )
}
