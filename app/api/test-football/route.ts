import { NextResponse } from 'next/server'

export async function GET() {
  const key = process.env.API_FOOTBALL_KEY

  if (!key) {
    return NextResponse.json({ error: 'API_FOOTBALL_KEY is missing' })
  }

  const res = await fetch(
    'https://v3.football.api-sports.io/fixtures?league=1&season=2026',
    {
      headers: { 'x-apisports-key': key },
      cache: 'no-store',
    }
  )

  const data = await res.json()
  return NextResponse.json(data)
}