'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Match, Prediction } from '@/types/database'
import { formatKickoff, timeUntil, isMatchLocked } from '@/lib/scoring'
import { STAGE_LABELS } from '@/types/database'

interface MatchCardProps {
  match: Match
  existingPrediction: Prediction | null
  userId: string
}

export default function MatchCard({ match, existingPrediction, userId }: MatchCardProps) {
  const supabase = createClient()
  const locked = isMatchLocked(match)

  const [home, setHome] = useState<string>(
    existingPrediction ? String(existingPrediction.predicted_home_score) : ''
  )
  const [away, setAway] = useState<string>(
    existingPrediction ? String(existingPrediction.predicted_away_score) : ''
  )
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit() {
    setError(null)
    const homeNum = parseInt(home, 10)
    const awayNum = parseInt(away, 10)

    if (Number.isNaN(homeNum) || Number.isNaN(awayNum) || homeNum < 0 || awayNum < 0) {
      setError('Enter a valid score for both teams.')
      return
    }

    setSaving(true)
    const { error: upsertError } = await supabase
      .from('predictions')
      .upsert(
        {
          user_id: userId,
          match_id: match.id,
          predicted_home_score: homeNum,
          predicted_away_score: awayNum,
        },
        { onConflict: 'user_id,match_id' }
      )
    setSaving(false)

    if (upsertError) {
      setError('Could not save your prediction. The match may have already started.')
      return
    }
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="ticket-card p-5">
      <div className="flex items-center justify-between mb-4 text-xs text-chalk/60">
        <span className="uppercase tracking-wider">
          {STAGE_LABELS[match.stage]}{match.group_name ? ` · ${match.group_name}` : ''}
        </span>
        <span className={locked ? 'text-red-400' : 'text-gold-400'}>
          {locked ? 'Locked' : `Closes in ${timeUntil(match.kickoff_at)}`}
        </span>
      </div>

      <div className="grid grid-cols-3 items-center gap-2">
        <div className="text-right">
          <p className="font-display text-xl leading-tight">{match.home_team?.name ?? 'TBD'}</p>
          <p className="text-2xl">{match.home_team?.flag_emoji}</p>
        </div>

        <div className="flex items-center justify-center gap-2">
          {locked && match.status === 'completed' ? (
            <>
              <span className="scoreboard-digit text-4xl text-gold-400">{match.home_score}</span>
              <span className="text-chalk/40">–</span>
              <span className="scoreboard-digit text-4xl text-gold-400">{match.away_score}</span>
            </>
          ) : (
            <>
              <input
                type="number"
                min={0}
                disabled={locked}
                value={home}
                onChange={(e) => setHome(e.target.value)}
                className="input-score"
                aria-label={`Predicted score for ${match.home_team?.name}`}
              />
              <span className="text-chalk/40 scoreboard-digit text-2xl">–</span>
              <input
                type="number"
                min={0}
                disabled={locked}
                value={away}
                onChange={(e) => setAway(e.target.value)}
                className="input-score"
                aria-label={`Predicted score for ${match.away_team?.name}`}
              />
            </>
          )}
        </div>

        <div className="text-left">
          <p className="font-display text-xl leading-tight">{match.away_team?.name ?? 'TBD'}</p>
          <p className="text-2xl">{match.away_team?.flag_emoji}</p>
        </div>
      </div>

      <p className="text-center text-xs text-chalk/50 mt-3">{formatKickoff(match.kickoff_at)}</p>

      {!locked && (
        <div className="mt-4 flex items-center justify-center gap-3">
          <button onClick={handleSubmit} disabled={saving} className="btn-primary">
            {saving ? 'Saving…' : existingPrediction ? 'Update prediction' : 'Submit prediction'}
          </button>
          {saved && <span className="text-sm text-gold-400">Saved ✓</span>}
        </div>
      )}

      {match.status === 'completed' && existingPrediction?.points_awarded != null && (
        <p className="text-center text-sm mt-3 text-chalk/70">
          Your prediction: {existingPrediction.predicted_home_score}–{existingPrediction.predicted_away_score} ·{' '}
          <span className={existingPrediction.points_awarded > 0 ? 'text-gold-400' : 'text-chalk/50'}>
            {existingPrediction.points_awarded} pts
          </span>
        </p>
      )}

      {error && <p className="text-center text-sm text-red-400 mt-3">{error}</p>}
    </div>
  )
}
