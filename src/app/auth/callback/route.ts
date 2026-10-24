import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { safeNext } from '@/lib/auth/redirect'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const next = safeNext(url.searchParams.get('next'))
  const code = url.searchParams.get('code')
  if (code && !url.searchParams.has('error')) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(new URL(next, url.origin))
  }
  const destination = new URL('/login', url.origin)
  destination.searchParams.set('error', url.searchParams.get('error_code') === 'otp_expired' ? 'otp_expired' : 'callback')
  destination.searchParams.set('next', next)
  // Clear the error fragment inherited from Supabase's redirect.
  return NextResponse.redirect(`${destination.href}#`)
}
