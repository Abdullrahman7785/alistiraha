import { createClient } from '@/lib/supabase/server'
import NavBar from '@/components/NavBar'

export default async function LeaderboardPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, total_points, exact_score_count')
    .order('total_points', { ascending: false })
    .order('exact_score_count', { ascending: false })

  const ranked = (profiles ?? []).map((p, i) => ({ ...p, rank: i + 1 }))

  return (
    <div>
      <NavBar />
      <main className="max-w-2xl mx-auto px-4 py-10">
        <h1 className="font-display text-4xl mb-1">Leaderboard</h1>
        <p className="text-chalk/60 mb-8">Ranked by total points, then exact-score predictions.</p>

        <div className="ticket-card overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="text-xs uppercase tracking-wider text-chalk/50 border-b border-pitch-800">
                <th className="px-5 py-3 font-normal">Rank</th>
                <th className="px-5 py-3 font-normal">Player</th>
                <th className="px-5 py-3 font-normal text-right">Exact</th>
                <th className="px-5 py-3 font-normal text-right">Points</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((row) => (
                <tr
                  key={row.id}
                  className={`border-b border-pitch-800/60 last:border-0 ${
                    row.id === user?.id ? 'bg-gold-500/10' : ''
                  }`}
                >
                  <td className="px-5 py-3 scoreboard-digit text-lg">
                    {row.rank <= 3 ? <span className="text-gold-400">{row.rank}</span> : row.rank}
                  </td>
                  <td className="px-5 py-3">
                    {row.full_name}
                    {row.id === user?.id && <span className="text-gold-400 text-xs ml-2">(you)</span>}
                  </td>
                  <td className="px-5 py-3 text-right text-chalk/70">{row.exact_score_count}</td>
                  <td className="px-5 py-3 text-right scoreboard-digit text-xl text-gold-400">
                    {row.total_points}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {ranked.length === 0 && (
          <p className="text-chalk/50 text-sm mt-6">No players yet — be the first to predict a match.</p>
        )}
      </main>
    </div>
  )
}
