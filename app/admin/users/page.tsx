import { createClient } from '@/lib/supabase/server'
import NavBar from '@/components/NavBar'
import AdminSubNav from '@/components/AdminSubNav'
import RoleToggle from './RoleToggle'

export default async function AdminUsersPage() {
  const supabase = createClient()

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name, mobile_number, role, total_points, exact_score_count, created_at')
    .order('created_at', { ascending: false })

  return (
    <div>
      <NavBar />
      <main className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="font-display text-4xl mb-1">Manage users</h1>
        <p className="text-chalk/60 mb-6">{profiles?.length ?? 0} registered players.</p>
        <AdminSubNav active="/admin/users" />

        <div className="ticket-card overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="text-xs uppercase tracking-wider text-chalk/50 border-b border-pitch-800">
                <th className="px-4 py-3 font-normal">Name</th>
                <th className="px-4 py-3 font-normal">Mobile</th>
                <th className="px-4 py-3 font-normal text-right">Points</th>
                <th className="px-4 py-3 font-normal">Role</th>
              </tr>
            </thead>
            <tbody>
              {(profiles ?? []).map((p) => (
                <tr key={p.id} className="border-b border-pitch-800/60 last:border-0">
                  <td className="px-4 py-3">{p.full_name}</td>
                  <td className="px-4 py-3 text-chalk/60">{p.mobile_number}</td>
                  <td className="px-4 py-3 text-right scoreboard-digit text-gold-400">{p.total_points}</td>
                  <td className="px-4 py-3">
                    <RoleToggle userId={p.id} currentRole={p.role} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  )
}
