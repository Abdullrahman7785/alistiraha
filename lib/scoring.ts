import type { Match, Prediction } from '@/types/database'

export const POINTS_EXACT = 6
export const POINTS_CORRECT_OUTCOME = 3
export const POINTS_INCORRECT = 0

/**
 * Mirrors the SQL scoring logic in calculate_match_points() so the UI can
 * show a "you scored X points" preview without round-tripping to the
 * server. The database trigger is the actual source of truth — this is
 * presentation-only and must be kept in sync with migration 0002.
 */
export function calculatePoints(
  predictedHome: number,
  predictedAway: number,
  actualHome: number,
  actualAway: number
): { points: number; isExact: boolean } {
  const isExact = predictedHome === actualHome && predictedAway === actualAway
  if (isExact) return { points: POINTS_EXACT, isExact: true }

  const predictedOutcome = outcomeOf(predictedHome, predictedAway)
  const actualOutcome = outcomeOf(actualHome, actualAway)

  return {
    points: predictedOutcome === actualOutcome ? POINTS_CORRECT_OUTCOME : POINTS_INCORRECT,
    isExact: false,
  }
}

function outcomeOf(home: number, away: number): 'home' | 'away' | 'draw' {
  if (home > away) return 'home'
  if (home < away) return 'away'
  return 'draw'
}

export function isMatchLocked(match: Match): boolean {
  return match.status !== 'scheduled' || new Date(match.kickoff_at) <= new Date()
}

export function formatKickoff(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function timeUntil(iso: string): string {
  const diffMs = new Date(iso).getTime() - Date.now()
  if (diffMs <= 0) return 'Kicked off'
  const hours = Math.floor(diffMs / (1000 * 60 * 60))
  const days = Math.floor(hours / 24)
  if (days > 0) return `${days}d ${hours % 24}h`
  const minutes = Math.floor((diffMs / (1000 * 60)) % 60)
  return `${hours}h ${minutes}m`
}
