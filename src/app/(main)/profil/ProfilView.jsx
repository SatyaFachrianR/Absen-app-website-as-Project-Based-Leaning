'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Briefcase, ChevronDown, ChevronRight, Clock, FileText, HelpCircle, LogOut, Mail, Moon, Phone, Store, Wallet } from 'lucide-react'
import Card from '../../../components/Card.jsx'
import { useTheme } from '../../../context/ThemeContext.jsx'
import { formatJamShift } from '../../../lib/waktu.js'
import SaklarNotifikasi from '../../../components/SaklarNotifikasi.jsx'
import { KUNCI_USER } from '../../../lib/antrean.js'
import { matiinNotifikasi } from '../../../lib/notifikasi.js'
import { createClient } from '../../../lib/supabase/client.js'

// profil datang dari page.jsx (server), isinya baris karyawan + kantor + shift
export default function ProfilView({ profil }) {
  const router = useRouter()
  const [bukaBantuan, setBukaBantuan] = useState(false)
  const { theme, toggleTheme } = useTheme()

  // Logout: hapus sesi di Supabase + cookie, terus balik ke /login
  async function keluar() {
    localStorage.removeItem(KUNCI_USER) // halaman offline nggak bisa absen atas nama dia lagi
    await matiinNotifikasi().catch(() => {}) // gagal pun logout tetap lanjut
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  // created_at -> 'Desember 2026'
  const sejak = new Date(profil.created_at).toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' })

  // Data info diatur jadi array biar tinggal di-.map()
  const info = [
    { Icon: Briefcase, label: 'Role', value: profil.role === 'admin' ? 'Admin / PIC' : 'Karyawan' },
    { Icon: Store, label: 'Outlet', value: profil.kantor?.nama ?? '–' },
    { Icon: Clock, label: 'Shift dasar', value: profil.shift ? `${profil.shift.nama} (${formatJamShift(profil.shift.jam_masuk)}–${formatJamShift(profil.shift.jam_pulang)})` : '–' },
    { Icon: Phone, label: 'Nomor HP', value: profil.telepon ? `+${profil.telepon}` : '–' },
    { Icon: Mail, label: 'Email', value: profil.email },
  ]

  return (
    <div className="flex flex-col gap-5">
      {/* Kartu identitas */}
      <div className="rounded-3xl bg-accent p-6 text-on-accent">
        <div className="flex items-center gap-4">
          <div className="grid h-16 w-16 place-items-center rounded-full bg-on-accent text-2xl font-extrabold text-accent">
            {profil.nama.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-xl font-extrabold">{profil.nama}</p>
            <p className="text-sm font-medium opacity-70">Bergabung {sejak}</p>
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
          <span className={`ml-auto flex h-7 w-12 items-center rounded-full p-1 transition ${theme === 'dark' ? 'bg-accent' : 'bg-line'}`}>
            <span className={`h-5 w-5 rounded-full bg-ink transition ${theme === 'dark' ? 'translate-x-5' : ''}`} />
          </span>
        </button>
        <SaklarNotifikasi />
        <Link href="/pengajuan" className="flex items-center gap-3 rounded-2xl p-3 text-left hover:bg-bg">
          <FileText size={18} /> <span className="font-medium">Izin, sakit & cuti</span>
          <ChevronRight size={18} className="ml-auto text-muted" />
        </Link>
        <Link href="/gaji" className="flex items-center gap-3 rounded-2xl p-3 text-left hover:bg-bg">
          <Wallet size={18} /> <span className="font-medium">Slip gaji</span>
          <ChevronRight size={18} className="ml-auto text-muted" />
        </Link>
        <button onClick={() => setBukaBantuan(!bukaBantuan)} className="flex items-center gap-3 rounded-2xl p-3 text-left hover:bg-bg">
          <HelpCircle size={18} /> <span className="font-medium">Bantuan</span>
          <ChevronDown size={18} className={`ml-auto text-muted transition ${bukaBantuan ? 'rotate-180' : ''}`} />
        </button>
        {/* Muncul cuma kalau bukaBantuan = true */}
        {bukaBantuan && (
          <div className="px-3 pb-3 text-sm text-muted">
            <p>Lupa password, salah shift, atau data diri salah? Hubungi PIC/admin outlet.</p>
            <p className="mt-1">Lupa absen pulang? Otomatis ditutup di jam shift selesai, tanpa lembur. Kalau salah, minta admin koreksi.</p>
          </div>
        )}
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
