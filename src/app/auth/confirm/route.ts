import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { safeNext } from '@/lib/auth/redirect'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const token = url.searchParams.get('token_hash')
  const type = url.searchParams.get('type')
  if (token && (type === 'email' || type === 'recovery' || type === 'signup')) {
    const supabase = await createClient()
    const { error } = await supabase.auth.verifyOtp({ token_hash: token, type })
    if (!error) return NextResponse.redirect(new URL(safeNext(url.searchParams.get('next')), url.origin))
  }
  return NextResponse.redirect(new URL('/login?error=callback', url.origin))
}
