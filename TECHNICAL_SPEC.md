# World Cup Prediction Platform — Technical Specification

Companion document to the working codebase. Covers the sections not expressed in code: stack rationale, schema reference, ranking math, admin panel walkthrough, non-functional requirements, MVP scope, future work, timeline, and success criteria.

---

## 1. Technology Stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | Next.js 14 (App Router) + React 18 + TypeScript | Server Components let pages fetch data directly from Supabase with no API layer to maintain; file-based routing matches the page list in the brief 1:1. |
| Styling | Tailwind CSS | Fast to build a distinctive design system without a component library fighting the visual direction. |
| Backend / DB | Supabase (Postgres) | Single provider for auth, database, and row-level authorization — matches the brief's explicit requirement. |
| Auth | Supabase Auth (email/password) | Handles email verification and password reset out of the box; mobile number is stored as a profile field, not a second auth factor (see §2). |
| Scoring logic | Postgres trigger (`plpgsql`) | Points are calculated in the database, not the app server — so they can't be wrong due to a client bug and can't be skipped if someone calls the API directly. |
| Hosting | Vercel (frontend) + Supabase Cloud (backend) | Native Next.js support, generous free tier for an MVP-scale tournament app. |

**Why not a separate backend (Express/FastAPI)?** Supabase's Postgres + RLS + triggers fully covers this app's needs — predictions, scoring, leaderboards, and admin actions are all just authorized SQL operations. Adding a separate API server would duplicate the authorization logic that RLS already provides for free.

---

## 2. Database Schema

Full SQL lives in `supabase/migrations/`. Summary:

```
auth.users (Supabase-managed)
   └── profiles            (1:1) full_name, mobile_number, role, total_points, exact_score_count
teams                       name, flag_emoji, country_code
matches                     stage, group_name, home/away_team_id, kickoff_at, status, home/away_score
predictions                 user_id, match_id, predicted_home/away_score, points_awarded, is_exact
stage_winners               stage (unique), user_id, stage_points, stage_exact_count, finalized_at
```

**Key design decisions:**

- `profiles.total_points` and `profiles.exact_score_count` are **denormalized caches**, kept correct by the scoring trigger. The leaderboard page is a single indexed `ORDER BY` with no aggregation at read time — this matters once a tournament has thousands of predictions.
- `predictions` has a `unique (user_id, match_id)` constraint — one prediction per match, enforced by the database, not just the UI.
- `matches.status` (`scheduled` → `locked` → `completed`) is the gate for every prediction-related permission. A match is never deleted on completion; its row becomes the permanent historical record.
- Mobile number is **not** used for OTP login — it's a profile field collected at registration per the brief, validated with a basic E.164-ish regex. If SMS verification is wanted later, see §7.

---

## 3. Ranking & Scoring Calculation

### Per-match points (fixed rule, not configurable in MVP)

| Outcome | Points |
|---|---|
| Exact score match | 6 |
| Correct winner/draw, wrong score | 3 |
| Wrong winner/draw | 0 |

Implemented once, in two places that must stay in sync:
- **`calculate_match_points()`** (Postgres trigger, source of truth) — fires when an admin saves a result.
- **`lib/scoring.ts`** (`calculatePoints()`) — client-side mirror, used only for instant UI feedback, never trusted for actual scoring.

### Overall leaderboard

`ORDER BY total_points DESC, exact_score_count DESC` — ties broken by who has more exact scores, not arbitrarily by signup order.

### Stage winner (Rewards page)

Tiebreak chain, applied in order:
1. **Highest points earned during that stage** — only matches in that stage count, not cumulative tournament points.
2. **Most exact-score predictions in that stage.**
3. **Earliest average submission time relative to kickoff**, across the stage's matches.

> **Design decision on rule 3:** the brief said "earliest prediction submission time" without specifying per-match or stage-wide. We implemented it as the **average gap between submission time and kickoff across all the user's predictions in that stage** (`recalc_stage_points()` SQL function), rather than a single match's timestamp. Rationale: a stage has many matches, and rewarding the person who is *consistently* early (not just lucky on one fast click) better reflects genuine engagement. This is isolated to one SQL function — if you'd rather use "earliest single prediction in the stage," it's a one-line change to swap `avg()` for `min()`.

This logic runs as a previewable RPC (`recalc_stage_points`) so an admin sees the standings *before* committing a winner — finalization is a separate, deliberate action (`stage_winners` insert), matching the brief's "permanently recorded" requirement.

---

## 4. Admin Panel

Four screens, reachable via a sub-nav once logged in as `role = 'admin'`:

| Screen | Route | What it does |
|---|---|---|
| Matches | `/admin/matches` | Create fixtures (stage, group, teams, kickoff time); list all fixtures with live status. |
| Results | `/admin/results` | Enter/correct final scores for locked or completed matches. Saving instantly fires the scoring trigger — points, leaderboard, and stage standings update in the same transaction. |
| Users | `/admin/users` | View all registered players and their points; promote/demote admin role. |
| Rewards | `/admin/rewards` | Preview live stage standings (via the tiebreak RPC) and lock in a winner per stage. Already-finalized stages show as read-only. |

Admin access is enforced **twice**: once in `middleware.ts` (redirects non-admins away from `/admin/*` before the page renders) and again via Postgres RLS (`is_admin()` policies) — so even a direct API call without going through the UI is blocked at the database layer.

---

## 5. Non-Functional Requirements

| Category | Requirement |
|---|---|
| **Security** | All write access gated by Postgres RLS, not just app-layer checks. Predictions for a match are hidden from other users until that match locks, preventing copying. Service-role key never exposed to the client. |
| **Data integrity** | Scoring logic lives in one trigger; a result can be corrected and points recalculate automatically rather than admins fixing user-facing scores by hand. |
| **Performance** | Leaderboard reads are O(1) index scans against denormalized columns, not live aggregation — stays fast regardless of total prediction volume. |
| **Availability** | Stateless Next.js frontend on Vercel; Supabase manages Postgres HA. No custom server to keep alive. |
| **Auditability** | `matches.result_entered_by` / `result_entered_at` and `stage_winners.finalized_by` record which admin took each scoring-affecting action. |
| **Accessibility** | Visible keyboard focus states (`:focus-visible` ring), semantic table markup for leaderboard/admin tables, labeled score inputs. |
| **Responsiveness** | Tested down to mobile widths; nav collapses on small screens (full mobile menu is a fast-follow, see §7). |

---

## 6. MVP Scope (what's built now)

- ✅ Email/password registration with mobile number capture, email verification, password reset
- ✅ Match creation (all 6 stages: Group → Final) and result entry
- ✅ Automatic 6/3/0 scoring on result entry, with live recalculation on correction
- ✅ Overall leaderboard, ranked and tie-broken
- ✅ Rewards page with permanent per-stage winners
- ✅ Dashboard: rank, points, upcoming matches, leaderboard preview
- ✅ Full admin panel: matches, results, users, rewards
- ✅ Row-level security covering every table

**Explicitly out of scope for MVP** (see §7 for the plan): mobile OTP verification, push/email notifications for prediction deadlines, social features (comments, friend groups), multi-tournament support (schema is currently single-tournament).

---

## 7. Future Enhancements

- **Deadline reminders** — email/push notification N hours before kickoff for users with no prediction yet.
- **Mini-leagues** — private groups of friends with their own leaderboard, layered on top of the global one.
- **Mobile OTP** — if mobile number should become a second factor rather than just a stored field, add Supabase Auth's phone provider.
- **Multi-tournament support** — the schema is single-tournament; adding a `tournaments` table and a `tournament_id` FK on `matches`/`stage_winners` would let the same platform run future World Cups (or other competitions) without a schema rewrite.
- **Bonus prediction types** — e.g. "golden boot" or "tournament winner" predictions, each with their own scoring rule, additive to the match-level system already in place.
- **Mobile app shell** — the data layer (Supabase + RLS) is reusable as-is from a React Native client if a native app is wanted later.

---

## 8. Estimated Timeline

| Phase | Scope | Estimate |
|---|---|---|
| 1. Foundation | Schema, RLS, auth flows, scoring trigger (this is what's been built) | 1–1.5 weeks |
| 2. Core UI | Dashboard, predictions, leaderboard, rewards pages | 1 week |
| 3. Admin panel | Match/result/user/reward management | 0.5–1 week |
| 4. QA & polish | Cross-device testing, RLS penetration check, copy pass | 0.5–1 week |
| 5. Launch prep | Real tournament fixture data load, admin training, soft launch | 0.5 week |
| **Total** | | **~4–5 weeks** for one full-stack developer, less with two working in parallel on frontend/backend. |

---

## 9. Success Criteria

- A new user can register, verify their email, log in, and submit a prediction for an open match without assistance.
- Entering a result as an admin updates the affected users' points and the leaderboard within the same request — no manual recalculation step, ever.
- No user can view another user's prediction for a match that hasn't started.
- Each tournament stage produces exactly one permanently-recorded winner, and that record never silently changes.
- The leaderboard remains correct and fast as predictions scale to a full 64-match tournament with hundreds of concurrent users.
