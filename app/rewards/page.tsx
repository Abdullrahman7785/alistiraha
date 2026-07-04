import { createClient } from '@/lib/supabase/server'
import NavBar from '@/components/NavBar'
import { STAGE_ORDER, STAGE_LABELS } from '@/types/database'
import type { StageWinner } from '@/types/database'

export default async function RewardsPage() {
  const supabase = createClient()

  const { data: winners } = await supabase
    .from('stage_winners')
    .select('*, user:profiles(full_name)')

  const winnersByStage = new Map<string, StageWinner>(
    (winners ?? []).map((w) => [w.stage, w as unknown as StageWinner])
  )

  return (
    <div>
      <NavBar />
      <main className="max-w-2xl mx-auto px-4 py-10">
        <h1 className="font-display text-4xl mb-1">Rewards</h1>
        <p className="text-chalk/60 mb-8">
          One winner per stage, locked in permanently once the stage ends. Everyone keeps competing for the next one.
        </p>

        <div className="space-y-4">
          {STAGE_ORDER.map((stage) => {
            const winner = winnersByStage.get(stage)
            return (
              <div key={stage} className="ticket-card p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-chalk/50 mb-1">
                    {STAGE_LABELS[stage]}
                  </p>
                  {winner ? (
                    <p className="font-display text-2xl text-gold-400">{winner.user?.full_name}</p>
                  ) : (
                    <p className="text-chalk/40 italic">Not decided yet</p>
                  )}
                </div>
                {winner ? (
                  <div className="text-right">
                    <p className="scoreboard-digit text-3xl text-gold-400">{winner.stage_points}</p>
                    <p className="text-xs text-chalk/50">{winner.stage_exact_count} exact</p>
                  </div>
                ) : (
                  <span className="text-3xl opacity-20">🏆</span>
                )}
              </div>
            )
          })}
        </div>
      </main>
    </div>
  )
}
