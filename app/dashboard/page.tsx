import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import NavBar from '@/components/NavBar'
import { formatKickoff, timeUntil } from '@/lib/scoring'
import type { Match } from '@/types/database'

export default async function DashboardPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, total_points, exact_score_count')
    .eq('id', user.id)
    .single()

  const { data: allProfiles } = await supabase
    .from('profiles')
    .select('id, total_points')
    .order('total_points', { ascending: false })

  const rank = (allProfiles ?? []).findIndex((p) => p.id === user.id) + 1
  const totalPlayers = allProfiles?.length ?? 0

  const { data: upcomingMatches } = await supabase
    .from('matches')
    .select('*, home_team:teams!matches_home_team_id_fkey(*), away_team:teams!matches_away_team_id_fkey(*)')
    .eq('status', 'scheduled')
    .order('kickoff_at', { ascending: true })
    .limit(3)

  const { data: topThree } = await supabase
    .from('profiles')
    .select('id, full_name, total_points')
    .order('total_points', { ascending: false })
    .limit(3)

  const typedMatches = (upcomingMatches ?? []) as unknown as Match[]

  return (
    <div>
      <NavBar />
      <main className="max-w-4xl mx-auto px-4 py-10 space-y-10">
        <div>
          <p className="text-chalk/60">Welcome back,</p>
          <h1 className="font-display text-4xl text-gold-400">{profile?.full_name}</h1>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div className="ticket-card p-5 text-center">
            <p className="text-xs uppercase tracking-wider text-chalk/50 mb-2">Your rank</p>
            <p className="scoreboard-digit text-4xl">
              {rank > 0 ? `#${rank}` : '—'}
              <span className="text-sm text-chalk/40 ml-1">/{totalPlayers}</span>
            </p>
          </div>
          <div className="ticket-card p-5 text-center">
            <p className="text-xs uppercase tracking-wider text-chalk/50 mb-2">Total points</p>
            <p className="scoreboard-digit text-4xl text-gold-400">{profile?.total_points ?? 0}</p>
          </div>
          <div className="ticket-card p-5 text-center">
            <p className="text-xs uppercase tracking-wider text-chalk/50 mb-2">Exact scores</p>
            <p className="scoreboard-digit text-4xl">{profile?.exact_score_count ?? 0}</p>
          </div>
        </div>

        <section>
          <div className="flex items-center justify-between mb-4">
            <p className="stage-divider flex-1">Up next</p>
          </div>
          {typedMatches.length === 0 ? (
            <p className="text-chalk/50 text-sm">No upcoming matches scheduled yet.</p>
          ) : (
            <div className="space-y-3">
              {typedMatches.map((m) => (
                <div key={m.id} className="ticket-card p-4 flex items-center justify-between">
                  <span className="font-display text-lg">
                    {m.home_team?.flag_emoji} {m.home_team?.name} vs {m.away_team?.name} {m.away_team?.flag_emoji}
                  </span>
                  <div className="text-right">
                    <p className="text-sm text-chalk/60">{formatKickoff(m.kickoff_at)}</p>
                    <p className="text-xs text-gold-400">closes in {timeUntil(m.kickoff_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Link href="/predictions" className="btn-primary inline-block mt-4">
            Make predictions
          </Link>
        </section>

        <section>
          <p className="stage-divider mb-4">Top of the table</p>
          <div className="ticket-card divide-y divide-pitch-800">
            {(topThree ?? []).map((p, i) => (
              <div key={p.id} className="flex items-center justify-between px-5 py-3">
                <span><span className="text-gold-400 scoreboard-digit mr-3">{i + 1}</span>{p.full_name}</span>
                <span className="scoreboard-digit text-gold-400">{p.total_points}</span>
              </div>
            ))}
          </div>
          <Link href="/leaderboard" className="text-gold-400 text-sm hover:underline inline-block mt-3">
            View full leaderboard →
          </Link>
        </section>
      </main>
    </div>
  )
}
