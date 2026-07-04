import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import SignOutButton from './SignOutButton'

export default async function NavBar() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  let isAdmin = false
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()
    isAdmin = profile?.role === 'admin'
  }

  const links = [
    { href: '/dashboard', label: 'Dashboard' },
    { href: '/predictions', label: 'Predictions' },
    { href: '/leaderboard', label: 'Leaderboard' },
    { href: '/rewards', label: 'Rewards' },
  ]

  return (
    <nav className="border-b border-pitch-800 bg-pitch-950/80 backdrop-blur sticky top-0 z-10">
      <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/dashboard" className="font-display text-2xl text-gold-400 tracking-wide">
          MATCHDAY
        </Link>
        <div className="hidden sm:flex items-center gap-6 text-sm">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="text-chalk/80 hover:text-gold-400 transition-colors">
              {l.label}
            </Link>
          ))}
          {isAdmin && (
            <Link href="/admin/matches" className="text-chalk/80 hover:text-gold-400 transition-colors">
              Admin
            </Link>
          )}
        </div>
        <SignOutButton />
      </div>
    </nav>
  )
}
