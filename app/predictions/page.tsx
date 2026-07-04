import { createClient } from '@/lib/supabase/server'
import NavBar from '@/components/NavBar'
import MatchCard from '@/components/MatchCard'
import type { Match, Prediction } from '@/types/database'

export default async function PredictionsPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: matches } = await supabase
    .from('matches')
    .select('*, home_team:teams!matches_home_team_id_fkey(*), away_team:teams!matches_away_team_id_fkey(*)')
    .order('kickoff_at', { ascending: true })

  const { data: predictions } = await supabase
    .from('predictions')
    .select('*')
    .eq('user_id', user.id)

  const predictionsByMatch = new Map<string, Prediction>(
    (predictions ?? []).map((p) => [p.match_id, p as Prediction])
  )

  const typedMatches = (matches ?? []) as unknown as Match[]
  const upcoming = typedMatches.filter((m) => m.status === 'scheduled')
  const closedOrDone = typedMatches.filter((m) => m.status !== 'scheduled')

  return (
    <div>
      <NavBar />
      <main className="max-w-3xl mx-auto px-4 py-10 space-y-10">
        <div>
          <h1 className="font-display text-4xl mb-1">Predictions</h1>
          <p className="text-chalk/60">Submit your score before kickoff. Once a match starts, it locks.</p>
        </div>

        <section className="space-y-4">
          <p className="stage-divider">Open for predictions</p>
          {upcoming.length === 0 && (
            <p className="text-chalk/50 text-sm">No upcoming matches right now — check back soon.</p>
          )}
          {upcoming.map((match) => (
            <MatchCard
              key={match.id}
              match={match}
              existingPrediction={predictionsByMatch.get(match.id) ?? null}
              userId={user.id}
            />
          ))}
        </section>

        {closedOrDone.length > 0 && (
          <section className="space-y-4">
            <p className="stage-divider">Locked &amp; completed</p>
            {closedOrDone.map((match) => (
              <MatchCard
                key={match.id}
                match={match}
                existingPrediction={predictionsByMatch.get(match.id) ?? null}
                userId={user.id}
              />
            ))}
          </section>
        )}
      </main>
    </div>
  )
}
