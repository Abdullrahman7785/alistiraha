'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Match } from '@/types/database'

export default function ResultRow({ match, stageLabel }: { match: Match; stageLabel: string }) {
  const supabase = createClient()
  const router = useRouter()

  const [home, setHome] = useState(match.home_score?.toString() ?? '')
  const [away, setAway] = useState(match.away_score?.toString() ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  async function handleSave() {
    setError(null)
    const homeNum = parseInt(home, 10)
    const awayNum = parseInt(away, 10)
    if (Number.isNaN(homeNum) || Number.isNaN(awayNum) || homeNum < 0 || awayNum < 0) {
      setError('Enter a valid final score for both teams.')
      return
    }

    setSaving(true)
    const { data: { user } } = await supabase.auth.getUser()
    const { error: updateError } = await supabase
      .from('matches')
      .update({
        home_score: homeNum,
        away_score: awayNum,
        status: 'completed',
        result_entered_by: user?.id,
        result_entered_at: new Date().toISOString(),
      })
      .eq('id', match.id)
    setSaving(false)

    if (updateError) {
      setError(updateError.message)
      return
    }
    setSaved(true)
    router.refresh()
  }

  return (
    <div className="ticket-card p-5 flex items-center justify-between gap-4">
      <div>
        <p className="text-xs uppercase tracking-wider text-chalk/50">{stageLabel}</p>
        <p className="font-display text-lg">
          {match.home_team?.name} vs {match.away_team?.name}
        </p>
        <p className="text-xs text-chalk/50">
          {match.status === 'completed' ? 'Result entered — edit if needed' : 'Awaiting result'}
        </p>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="number"
          min={0}
          value={home}
          onChange={(e) => setHome(e.target.value)}
          className="input-score w-14 h-14 text-2xl"
          aria-label={`${match.home_team?.name} final score`}
        />
        <span className="text-chalk/40">–</span>
        <input
          type="number"
          min={0}
          value={away}
          onChange={(e) => setAway(e.target.value)}
          className="input-score w-14 h-14 text-2xl"
          aria-label={`${match.away_team?.name} final score`}
        />
        <button onClick={handleSave} disabled={saving} className="btn-primary ml-2">
          {saving ? 'Saving…' : 'Save result'}
        </button>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}
      {saved && <p className="text-sm text-gold-400">Points recalculated ✓</p>}
    </div>
  )
}
