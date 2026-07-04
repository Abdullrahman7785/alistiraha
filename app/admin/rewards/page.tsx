import { createClient } from '@/lib/supabase/server'
import NavBar from '@/components/NavBar'
import AdminSubNav from '@/components/AdminSubNav'
import { STAGE_ORDER, STAGE_LABELS } from '@/types/database'
import FinalizeStageCard from './FinalizeStageCard'

export default async function AdminRewardsPage() {
  const supabase = createClient()

  const { data: existingWinners } = await supabase
    .from('stage_winners')
    .select('*, user:profiles(full_name)')

  const winnersByStage = new Map((existingWinners ?? []).map((w) => [w.stage, w]))

  return (
    <div>
      <NavBar />
      <main className="max-w-3xl mx-auto px-4 py-10 space-y-6">
        <div>
          <h1 className="font-display text-4xl mb-1">Manage rewards</h1>
          <p className="text-chalk/60 mb-6">
            Finalizing a stage ranks players by stage points, then exact-score count, then earliest average
            submission time, and permanently records the winner.
          </p>
          <AdminSubNav active="/admin/rewards" />
        </div>

        <div className="space-y-4">
          {STAGE_ORDER.map((stage) => (
            <FinalizeStageCard
              key={stage}
              stage={stage}
              stageLabel={STAGE_LABELS[stage]}
              existingWinner={winnersByStage.get(stage) ?? null}
            />
          ))}
        </div>
      </main>
    </div>
  )
}
