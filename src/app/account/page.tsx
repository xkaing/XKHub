import { redirect } from 'next/navigation'
import { PublicShell } from '@/components/public-shell'
import { PageHeader } from '@/components/page-header'
import { AccountSettings } from '@/components/auth/account-settings'
import { getAccount } from '@/lib/auth/server'

export default async function AccountPage() {
  const { user, isAdmin } = await getAccount()
  if (!user) redirect('/login?next=/account')
  const nickname = typeof user.user_metadata?.nickname === 'string' ? user.user_metadata.nickname : user.email?.split('@')[0] || '我的账号'
  return <PublicShell><PageHeader title="账号与安全" description="管理个人信息、密码和通行密钥。" /><AccountSettings email={user.email ?? ''} nickname={nickname} isAdmin={isAdmin} /></PublicShell>
}
