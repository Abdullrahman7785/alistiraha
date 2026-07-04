export type TournamentStage =
  | 'group'
  | 'round_of_32'
  | 'round_of_16'
  | 'quarter_final'
  | 'semi_final'
  | 'final'

export const STAGE_ORDER: TournamentStage[] = [
  'group',
  'round_of_32',
  'round_of_16',
  'quarter_final',
  'semi_final',
  'final',
]

export const STAGE_LABELS: Record<TournamentStage, string> = {
  group: 'Group Stage',
  round_of_32: 'Round of 32',
  round_of_16: 'Round of 16',
  quarter_final: 'Quarter-Final',
  semi_final: 'Semi-Final',
  final: 'Final',
}

export type MatchStatus = 'scheduled' | 'locked' | 'completed'
export type AppRole = 'user' | 'admin'

export interface Profile {
  id: string
  full_name: string
  mobile_number: string
  role: AppRole
  total_points: number
  exact_score_count: number
  created_at: string
  updated_at: string
}

export interface Team {
  id: string
  name: string
  flag_emoji: string | null
  country_code: string | null
}

export interface Match {
  id: string
  stage: TournamentStage
  group_name: string | null
  home_team_id: string
  away_team_id: string
  kickoff_at: string
  status: MatchStatus
  home_score: number | null
  away_score: number | null
  result_entered_by: string | null
  result_entered_at: string | null
  created_at: string
  updated_at: string
  // joined convenience fields, populated by select queries
  home_team?: Team
  away_team?: Team
}

export interface Prediction {
  id: string
  user_id: string
  match_id: string
  predicted_home_score: number
  predicted_away_score: number
  points_awarded: number | null
  is_exact: boolean
  submitted_at: string
  updated_at: string
}

export interface StageWinner {
  id: string
  stage: TournamentStage
  user_id: string
  stage_points: number
  stage_exact_count: number
  avg_submission_offset_seconds: number | null
  finalized_by: string | null
  finalized_at: string
  // joined
  user?: Profile
}

export interface LeaderboardRow {
  id: string
  full_name: string
  total_points: number
  exact_score_count: number
  rank: number
}

export interface Database {
  public: {
    Tables: {
      profiles: { Row: Profile; Insert: Partial<Profile>; Update: Partial<Profile> }
      teams: { Row: Team; Insert: Partial<Team>; Update: Partial<Team> }
      matches: { Row: Match; Insert: Partial<Match>; Update: Partial<Match> }
      predictions: { Row: Prediction; Insert: Partial<Prediction>; Update: Partial<Prediction> }
      stage_winners: { Row: StageWinner; Insert: Partial<StageWinner>; Update: Partial<StageWinner> }
    }
  }
}
