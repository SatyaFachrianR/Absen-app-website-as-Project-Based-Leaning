import { NavLink } from 'react-router-dom'
import { History, Home, ScanFace, User } from 'lucide-react'

// Daftar menu di navigasi bawah (array berisi object)
const menu = [
  { to: '/home', label: 'Beranda', Icon: Home },
  { to: '/absen', label: 'Absen', Icon: ScanFace },
  { to: '/riwayat', label: 'Riwayat', Icon: History },
  { to: '/profil', label: 'Profil', Icon: User },
]

export default function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md px-5 pb-5">
      <div className="flex items-center justify-between rounded-full bg-ink p-2 shadow-2xl ring-1 ring-white/10">
        {/* .map() = ulangi buat setiap item di array "menu", hasilnya 4 tombol */}
        {menu.map(({ to, label, Icon }) => (
          <NavLink
            key={to}
            to={to}
            // NavLink ngasih tau kita "isActive" = apakah halaman ini lagi dibuka
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-full px-4 py-3 text-sm font-semibold transition ${
                isActive ? 'bg-lime text-ink' : 'text-white/50 hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={20} />
                {/* Teks label cuma muncul di menu yang aktif */}
                {isActive && <span>{label}</span>}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
