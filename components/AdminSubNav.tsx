import Link from 'next/link'

const adminLinks = [
  { href: '/admin/matches', label: 'Matches' },
  { href: '/admin/results', label: 'Results' },
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/rewards', label: 'Rewards' },
]

export default function AdminSubNav({ active }: { active: string }) {
  return (
    <div className="border-b border-pitch-800 -mt-2 mb-8">
      <div className="flex gap-6 text-sm">
        {adminLinks.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`pb-3 border-b-2 transition-colors ${
              active === l.href
                ? 'border-gold-500 text-gold-400'
                : 'border-transparent text-chalk/60 hover:text-chalk'
            }`}
          >
            {l.label}
          </Link>
        ))}
      </div>
    </div>
  )
}
