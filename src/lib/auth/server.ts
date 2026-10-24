import 'server-only'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function getAccount() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { user: null, isAdmin: false }
  const { data, error } = await supabase.rpc('is_admin')
  return { user, isAdmin: !error && data === true }
}

export async function requireAdmin(next: string) {
  const account = await getAccount()
  if (!account.user) redirect(`/login?next=${encodeURIComponent(next)}`)
  if (!account.isAdmin) redirect('/account')
  return account.user
}
