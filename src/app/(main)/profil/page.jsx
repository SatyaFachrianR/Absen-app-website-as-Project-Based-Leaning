'use client'

import { useRouter } from 'next/navigation'
import { Bell, Briefcase, ChevronRight, HelpCircle, LogOut, Mail, Moon, Phone, Store } from 'lucide-react'
import Card from '../../../components/Card.jsx'
import { useTheme } from '../../../context/ThemeContext.jsx'
import { user } from '../../../data/dummy.js'
import { createClient } from '../../../lib/supabase/client.js'

export default function Profil() {
  const router = useRouter()
  const { theme, toggleTheme } = useTheme()

  // Logout: hapus sesi di Supabase + cookie, terus balik ke /login
  async function keluar() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  // Data info diatur jadi array biar tinggal di-.map()
  const info = [
    { Icon: Briefcase, label: 'Jabatan', value: user.jabatan },
    { Icon: Store, label: 'Outlet', value: user.outlet },
    { Icon: Mail, label: 'Email', value: user.email },
    { Icon: Phone, label: 'No. HP', value: user.noHp },
  ]

  return (
    <div className="flex flex-col gap-5">
      {/* Kartu identitas */}
      <div className="rounded-3xl bg-lime p-6 text-ink">
        <div className="flex items-center gap-4">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-ink text-2xl font-extrabold text-lime">
            {user.nama.charAt(0)}
          </div>
          <div>
            <p className="text-xl font-extrabold">{user.nama}</p>
            <p className="text-sm font-medium opacity-70">{user.idKaryawan} · sejak {user.bergabung}</p>
          </div>
        </div>
      </div>

      <Card className="flex flex-col gap-4">
        {info.map(({ Icon, label, value }) => (
          <div key={label} className="flex items-center gap-3">
            <Icon size={18} className="text-muted" />
            <span className="text-sm text-muted">{label}</span>
            <span className="ml-auto text-sm font-semibold">{value}</span>
          </div>
        ))}
      </Card>

      <Card className="flex flex-col !p-2">
        {/* Saklar mode gelap */}
        <button onClick={toggleTheme} className="flex items-center gap-3 rounded-2xl p-3 text-left hover:bg-bg">
          <Moon size={18} />
          <span className="font-medium">Mode gelap</span>
          <span className={`ml-auto flex h-7 w-12 items-center rounded-full p-1 transition ${theme === 'dark' ? 'bg-lime' : 'bg-line'}`}>
            <span className={`h-5 w-5 rounded-full bg-ink transition ${theme === 'dark' ? 'translate-x-5' : ''}`} />
          </span>
        </button>
        <button className="flex items-center gap-3 rounded-2xl p-3 text-left hover:bg-bg">
          <Bell size={18} /> <span className="font-medium">Notifikasi</span>
          <ChevronRight size={18} className="ml-auto text-muted" />
        </button>
        <button className="flex items-center gap-3 rounded-2xl p-3 text-left hover:bg-bg">
          <HelpCircle size={18} /> <span className="font-medium">Bantuan</span>
          <ChevronRight size={18} className="ml-auto text-muted" />
        </button>
      </Card>

      <button
        onClick={keluar}
        className="flex items-center justify-center gap-2 rounded-2xl border border-red-500/40 py-4 font-semibold text-red-500 hover:bg-red-500/10"
      >
        <LogOut size={18} /> Keluar
      </button>
    </div>
  )
}
