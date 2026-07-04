'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { AppRole } from '@/types/database'

export default function RoleToggle({ userId, currentRole }: { userId: string; currentRole: AppRole }) {
  const supabase = createClient()
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function toggle() {
    setLoading(true)
    const newRole: AppRole = currentRole === 'admin' ? 'user' : 'admin'
    await supabase.from('profiles').update({ role: newRole }).eq('id', userId)
    setLoading(false)
    router.refresh()
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      className={`text-xs px-2.5 py-1 rounded-sm border ${
        currentRole === 'admin'
          ? 'border-gold-500 text-gold-400'
          : 'border-pitch-800 text-chalk/60'
      }`}
    >
      {currentRole === 'admin' ? 'Admin' : 'User'}
    </button>
  )
}
