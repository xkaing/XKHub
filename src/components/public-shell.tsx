import Image from 'next/image'
import Link from 'next/link'
import { AccountMenu } from '@/components/auth/account-menu'
import logo from '@/logo.png'

export function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex min-h-20 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-3" aria-label="XKHub 首页">
            <Image src={logo} alt="" width={36} height={36} className="rounded-lg" />
            <span className="text-lg font-semibold tracking-wide">XKHub</span>
          </Link>
          <div className="min-w-0"><AccountMenu showAdminLink /></div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8">{children}</main>
      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-8 text-xs text-muted-foreground sm:px-8"><span>XKHub · 潇凯的个人空间</span><span>记录所爱，慢慢积累。</span></footer>
    </div>
  )
}
