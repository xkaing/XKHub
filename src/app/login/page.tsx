import { PublicShell } from '@/components/public-shell'
import { LoginForm } from '@/components/auth/login-form'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { safeNext } from '@/lib/auth/redirect'

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const params = await searchParams
  return <PublicShell><Card className="mx-auto my-8 w-full max-w-md"><CardHeader><CardTitle>登录 XKHub</CardTitle><CardDescription>查看公开数据，登录后管理你的账号。</CardDescription></CardHeader><CardContent><LoginForm next={safeNext(params.next ?? '/')} callbackError={params.error ?? null} /></CardContent></Card></PublicShell>
}
