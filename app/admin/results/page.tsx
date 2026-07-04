import { createClient } from '@/lib/supabase/server'
import NavBar from '@/components/NavBar'
import AdminSubNav from '@/components/AdminSubNav'
import { STAGE_LABELS } from '@/types/database'
import type { Match } from '@/types/database'
import ResultRow from './ResultRow'

export default async function AdminResultsPage() {
  const supabase = createClient()

  const { data: matches } = await supabase
    .from('matches')
    .select('*, home_team:teams!matches_home_team_id_fkey(*), away_team:teams!matches_away_team_id_fkey(*)')
    .neq('status', 'scheduled')
    .order('kickoff_at', { ascending: false })

  const typedMatches = (matches ?? []) as unknown as Match[]

  return (
    <div>
      <NavBar />
      <main className="max-w-3xl mx-auto px-4 py-10 space-y-6">
        <div>
          <h1 className="font-display text-4xl mb-1">Enter results</h1>
          <p className="text-chalk/60 mb-6">
            Saving a result instantly recalculates points for every prediction on that match and updates the leaderboard.
          </p>
          <AdminSubNav active="/admin/results" />
        </div>

        {typedMatches.length === 0 && (
          <p className="text-chalk/50 text-sm">No locked or completed matches yet.</p>
        )}

        <div className="space-y-3">
          {typedMatches.map((m) => (
            <ResultRow key={m.id} match={m} stageLabel={STAGE_LABELS[m.stage]} />
          ))}
        </div>
      </main>
    </div>
  )
}
