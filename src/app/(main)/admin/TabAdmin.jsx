'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const tab = [
  ['/admin', 'Hari ini'],
  ['/admin/karyawan', 'Karyawan'],
  ['/admin/jadwal', 'Jadwal'],
  ['/admin/gaji', 'Gaji'],
  ['/admin/libur', 'Libur'],
  ['/admin/outlet', 'Outlet'],
]

export default function TabAdmin() {
  const pathname = usePathname()
  // '/admin' harus sama persis, soalnya semua tab lain juga diawali '/admin'
  const aktif = (alamat) => (alamat === '/admin' ? pathname === alamat : pathname.startsWith(alamat))
  return (
    <nav aria-label="Menu admin" className="flex gap-2 overflow-x-auto pb-1">
      {tab.map(([alamat, label]) => (
        <Link
          key={alamat}
          href={alamat}
          className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
            aktif(alamat) ? 'bg-fg text-bg' : 'border border-line bg-surface text-muted'
          }`}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}
