import { NextResponse } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase/service'
import type { TournamentStage } from '@/types/database'

function mapStage(round: string): TournamentStage {
  const r = round.toLowerCase()

  if (r.includes('final') && !r.includes('semi')) return 'final'
  if (r.includes('semi')) return 'semi_final'
  if (r.includes('quarter')) return 'quarter_final'
  if (r.includes('round of 16')) return 'round_of_16'
  if (r.includes('round of 32')) return 'round_of_32'

  return 'group'
}

function groupName(round: string) {
  const match = round.match(/Group\s+([A-Z])/i)
  return match ? `Group ${match[1].toUpperCase()}` : null
}

export async function GET() {
  const key = process.env.API_FOOTBALL_KEY

  if (!key) {
    return NextResponse.json({ error: 'API_FOOTBALL_KEY is missing' }, { status: 500 })
  }

  const supabase = createServiceRoleClient()
const db = supabase as any
  const res = await fetch(
    'https://v3.football.api-sports.io/fixtures?league=1&season=2026',
    {
      headers: {
        'x-apisports-key': key,
      },
      cache: 'no-store',
    }
  )

  const data = await res.json()
  const fixtures = data.response ?? []

  if (!fixtures.length) {
    return NextResponse.json({
      message: 'No fixtures found for FIFA World Cup 2026 yet.',
      apiResponse: data,
    })
  }

  const { data: existingTeams } = await db.from('teams').select('*')
  const teamMap = new Map<string, any>((existingTeams ?? []).map((t: any) => [t.name, t]))

  let teamsCreated = 0

  for (const fixture of fixtures) {
    for (const side of ['home', 'away'] as const) {
      const teamName = fixture.teams?.[side]?.name
      if (!teamName || teamMap.has(teamName)) continue

      const { data: insertedTeam, error } = await db
        .from('teams')
        .insert({
          name: teamName,
          flag_emoji: null,
          country_code: null,
        })
        .select()
        .single()

      if (!error && insertedTeam) {
        teamMap.set(teamName, insertedTeam)
        teamsCreated++
      }
    }
  }

  const { data: existingMatches } = await db
    .from('matches')
    .select('home_team_id, away_team_id, kickoff_at')

  const existingKeys = new Set(
    (existingMatches ?? []).map(
      (m: any) => `${m.home_team_id}|${m.away_team_id}|${m.kickoff_at}`
    )
  )

  let matchesCreated = 0

  for (const fixture of fixtures) {
    const homeName = fixture.teams?.home?.name
    const awayName = fixture.teams?.away?.name
    const kickoffAt = fixture.fixture?.date
    const round = fixture.league?.round ?? 'Group Stage'

    if (!homeName || !awayName || !kickoffAt) continue

    const homeTeam = teamMap.get(homeName)
    const awayTeam = teamMap.get(awayName)

    if (!homeTeam || !awayTeam) continue

    const matchKey = `${homeTeam.id}|${awayTeam.id}|${kickoffAt}`
    if (existingKeys.has(matchKey)) continue

    const { error } = await db.from('matches').insert({
      stage: mapStage(round),
      group_name: mapStage(round) === 'group' ? groupName(round) : null,
      home_team_id: homeTeam.id,
      away_team_id: awayTeam.id,
      kickoff_at: kickoffAt,
      status: fixture.fixture?.status?.short === 'FT' ? 'completed' : 'scheduled',
      home_score: fixture.goals?.home ?? null,
      away_score: fixture.goals?.away ?? null,
    })

    if (!error) {
      matchesCreated++
      existingKeys.add(matchKey)
    }
  }

  return NextResponse.json({
    success: true,
    fixturesFromApi: fixtures.length,
    teamsCreated,
    matchesCreated,
  })
}