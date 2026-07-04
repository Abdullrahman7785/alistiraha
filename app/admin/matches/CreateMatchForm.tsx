'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { STAGE_ORDER, STAGE_LABELS } from '@/types/database'
import type { Team, TournamentStage } from '@/types/database'

export default function CreateMatchForm({ teams }: { teams: Team[] }) {
  const supabase = createClient()
  const router = useRouter()

  const [stage, setStage] = useState<TournamentStage>('group')
  const [groupName, setGroupName] = useState('')
  const [homeTeamId, setHomeTeamId] = useState('')
  const [awayTeamId, setAwayTeamId] = useState('')
  const [kickoffAt, setKickoffAt] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (homeTeamId === awayTeamId) {
      setError('Home and away teams must be different.')
      return
    }

    setSaving(true)
    const { error: insertError } = await supabase.from('matches').insert({
      stage,
      group_name: stage === 'group' ? groupName : null,
      home_team_id: homeTeamId,
      away_team_id: awayTeamId,
      kickoff_at: new Date(kickoffAt).toISOString(),
      status: 'scheduled',
    })
    setSaving(false)

    if (insertError) {
      setError(insertError.message)
      return
    }

    setHomeTeamId('')
    setAwayTeamId('')
    setGroupName('')
    setKickoffAt('')
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="ticket-card p-5 space-y-4">
      <p className="stage-divider">New fixture</p>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-chalk/70 mb-1.5">Stage</label>
          <select
            value={stage}
            onChange={(e) => setStage(e.target.value as TournamentStage)}
            className="w-full bg-pitch-950 border border-pitch-800 rounded-sm px-3 py-2.5"
          >
            {STAGE_ORDER.map((s) => (
              <option key={s} value={s}>{STAGE_LABELS[s]}</option>
            ))}
          </select>
        </div>

        {stage === 'group' && (
          <div>
            <label className="block text-sm text-chalk/70 mb-1.5">Group</label>
            <input
              required
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group A"
              className="w-full bg-pitch-950 border border-pitch-800 rounded-sm px-3 py-2.5"
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-chalk/70 mb-1.5">Home team</label>
          <select
            required
            value={homeTeamId}
            onChange={(e) => setHomeTeamId(e.target.value)}
            className="w-full bg-pitch-950 border border-pitch-800 rounded-sm px-3 py-2.5"
          >
            <option value="">Select…</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.flag_emoji} {t.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm text-chalk/70 mb-1.5">Away team</label>
          <select
            required
            value={awayTeamId}
            onChange={(e) => setAwayTeamId(e.target.value)}
            className="w-full bg-pitch-950 border border-pitch-800 rounded-sm px-3 py-2.5"
          >
            <option value="">Select…</option>
            {teams.map((t) => <option key={t.id} value={t.id}>{t.flag_emoji} {t.name}</option>)}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm text-chalk/70 mb-1.5">Kickoff date &amp; time</label>
        <input
          type="datetime-local"
          required
          value={kickoffAt}
          onChange={(e) => setKickoffAt(e.target.value)}
          className="w-full bg-pitch-950 border border-pitch-800 rounded-sm px-3 py-2.5"
        />
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <button type="submit" disabled={saving} className="btn-primary">
        {saving ? 'Creating…' : 'Create fixture'}
      </button>
    </form>
  )
}
