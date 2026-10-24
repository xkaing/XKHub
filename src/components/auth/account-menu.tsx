'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import { UserRound } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuLabel, DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'

export function AccountMenu({ collapsed = false, showAdminLink = false }: { collapsed?: boolean; showAdminLink?: boolean }) {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [admin, setAdmin] = useState(false)
  const [error, setError] = useState('')
  const router = useRouter()
  useEffect(() => {
    const supabase = createClient()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => { setUser(session?.user ?? null); setReady(true) })
    return () => subscription.unsubscribe()
  }, [])
  useEffect(() => {
    let active = true
    if (user) void createClient().rpc('is_admin').then(({ data }) => { if (active) setAdmin(data === true) })
    else setAdmin(false)
    return () => { active = false }
  }, [user])
  if (!ready) return <div className="h-10" aria-label="账号加载中" />
  if (!user) return <Button variant="outline" asChild className="w-full"><Link href="/login" aria-label="登录账号"><UserRound className="size-4" />{!collapsed && '登录账号'}</Link></Button>
  const nickname = typeof user.user_metadata?.nickname === 'string' ? user.user_metadata.nickname : user.email?.split('@')[0] || '我的账号'
  return <div className="flex items-center gap-2">
    {showAdminLink && admin && <Button asChild variant="outline"><Link href="/dashboard">管理后台</Link></Button>}
    <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" className="h-auto w-full justify-start gap-3 p-2" aria-label="账号菜单"><span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted font-semibold">{nickname.slice(0, 1).toUpperCase()}</span>{!collapsed && <span className="min-w-0 max-w-24 text-left"><span className="block truncate">{nickname}</span><span className="block text-xs text-muted-foreground">{admin ? '管理员' : '普通账号'}</span></span>}</Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-64"><DropdownMenuLabel className="truncate">{user.email}</DropdownMenuLabel><DropdownMenuSeparator />{admin && <DropdownMenuItem asChild><Link href="/dashboard">管理后台</Link></DropdownMenuItem>}<DropdownMenuItem asChild><Link href="/account">账号与安全</Link></DropdownMenuItem><DropdownMenuItem onSelect={() => { void (async () => { const { error } = await createClient().auth.signOut(); if (error) { setError(error.message); return } router.replace('/login'); router.refresh() })() }}>退出登录</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
    {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
  </div>
}
