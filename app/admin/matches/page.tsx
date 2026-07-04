import { createClient } from '@/lib/supabase/server'
import NavBar from '@/components/NavBar'
import AdminSubNav from '@/components/AdminSubNav'
import { STAGE_LABELS } from '@/types/database'
import type { Match } from '@/types/database'
import CreateMatchForm from './CreateMatchForm'

export default async function AdminMatchesPage() {
  const supabase = createClient()

  const { data: teams } = await supabase.from('teams').select('*').order('name')
  const { data: matches } = await supabase
    .from('matches')
    .select('*, home_team:teams!matches_home_team_id_fkey(*), away_team:teams!matches_away_team_id_fkey(*)')
    .order('kickoff_at', { ascending: true })

  const typedMatches = (matches ?? []) as unknown as Match[]

  return (
    <div>
      <NavBar />
      <main className="max-w-3xl mx-auto px-4 py-10 space-y-10">
        <div>
          <h1 className="font-display text-4xl mb-1">Manage matches</h1>
          <p className="text-chalk/60 mb-6">Create fixtures. Enter results on the Results page once played.</p>
          <AdminSubNav active="/admin/matches" />
        </div>

        <CreateMatchForm teams={teams ?? []} />

        <section className="space-y-3">
          <p className="stage-divider">All fixtures</p>
          {typedMatches.map((m) => (
            <div key={m.id} className="ticket-card p-4 flex items-center justify-between text-sm">
              <div>
                <span className="text-xs uppercase tracking-wider text-chalk/50">
                  {STAGE_LABELS[m.stage]}{m.group_name ? ` · ${m.group_name}` : ''}
                </span>
                <p className="font-display text-lg">
                  {m.home_team?.name} vs {m.away_team?.name}
                </p>
              </div>
              <div className="text-right">
                <p className="text-chalk/60">{new Date(m.kickoff_at).toLocaleString()}</p>
                <p className="text-xs uppercase text-gold-400">{m.status}</p>
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  )
}
