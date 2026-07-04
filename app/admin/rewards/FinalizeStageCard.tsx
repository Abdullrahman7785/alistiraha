'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { TournamentStage } from '@/types/database'

interface StagePreviewRow {
  user_id: string
  stage_points: number
  stage_exact_count: number
  avg_submission_offset_seconds: number | null
}

export default function FinalizeStageCard({
  stage,
  stageLabel,
  existingWinner,
}: {
  stage: TournamentStage
  stageLabel: string
  existingWinner: { user?: { full_name: string }; stage_points: number } | null
}) {
  const supabase = createClient()
  const router = useRouter()

  const [preview, setPreview] = useState<StagePreviewRow[] | null>(null)
  const [names, setNames] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [finalizing, setFinalizing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function loadPreview() {
    setLoading(true)
    setError(null)
    const { data, error: rpcError } = await supabase.rpc('recalc_stage_points', { p_stage: stage })
    setLoading(false)

    if (rpcError) {
      setError(rpcError.message)
      return
    }

    const rows = (data ?? []) as StagePreviewRow[]
    setPreview(rows)

    if (rows.length > 0) {
      const { data: profileRows } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', rows.map((r) => r.user_id))
      const nameMap: Record<string, string> = {}
      for (const p of profileRows ?? []) nameMap[p.id] = p.full_name
      setNames(nameMap)
    }
  }

  async function finalizeWinner() {
    if (!preview || preview.length === 0) return
    const winner = preview[0]

    setFinalizing(true)
    setError(null)
    const { data: { user } } = await supabase.auth.getUser()

    const { error: insertError } = await supabase.from('stage_winners').upsert({
      stage,
      user_id: winner.user_id,
      stage_points: winner.stage_points,
      stage_exact_count: winner.stage_exact_count,
      avg_submission_offset_seconds: winner.avg_submission_offset_seconds,
      finalized_by: user?.id,
      finalized_at: new Date().toISOString(),
    }, { onConflict: 'stage' })

    setFinalizing(false)

    if (insertError) {
      setError(insertError.message)
      return
    }
    router.refresh()
  }

  return (
    <div className="ticket-card p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-chalk/50">{stageLabel}</p>
          {existingWinner ? (
            <p className="font-display text-xl text-gold-400">
              Winner: {existingWinner.user?.full_name} ({existingWinner.stage_points} pts)
            </p>
          ) : (
            <p className="text-chalk/40 italic">Not finalized</p>
          )}
        </div>
        {!existingWinner && (
          <button onClick={loadPreview} disabled={loading} className="btn-secondary text-sm">
            {loading ? 'Loading…' : 'Preview standings'}
          </button>
        )}
      </div>

      {error && <p className="text-sm text-red-400 mt-3">{error}</p>}

      {preview && !existingWinner && (
        <div className="mt-4 space-y-2">
          {preview.length === 0 ? (
            <p className="text-sm text-chalk/50">No completed matches in this stage yet.</p>
          ) : (
            <>
              <table className="w-full text-sm">
                <tbody>
                  {preview.slice(0, 5).map((row, i) => (
                    <tr key={row.user_id} className={i === 0 ? 'text-gold-400' : 'text-chalk/70'}>
                      <td className="py-1">{i + 1}. {names[row.user_id] ?? row.user_id}</td>
                      <td className="py-1 text-right">{row.stage_points} pts</td>
                      <td className="py-1 text-right pl-4">{row.stage_exact_count} exact</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button onClick={finalizeWinner} disabled={finalizing} className="btn-primary text-sm mt-2">
                {finalizing ? 'Finalizing…' : `Lock in ${names[preview[0].user_id]} as winner`}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
