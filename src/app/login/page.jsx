'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Eye, EyeOff, Lock, UserRound } from 'lucide-react'
import Button from '../../components/Button.jsx'
import ThemeToggle from '../../components/ThemeToggle.jsx'
import { createClient } from '../../lib/supabase/client.js'
import { masukPakaiTelepon } from './aksi.js'

// Halaman Login. ID karyawan = nomor HP atau email, dicek ke Supabase Auth.
export default function Login() {
  const router = useRouter()

  // State = "ingatan" komponen. Setiap state berubah, tampilan ikut di-update.
  const [idKaryawan, setIdKaryawan] = useState('') // nomor HP atau email
  const [password, setPassword] = useState('')
  const [lihatPassword, setLihatPassword] = useState(false)
  const [infoLupa, setInfoLupa] = useState(false) // true = tampilin info lupa password
  const [pesanError, setPesanError] = useState('') // teks merah kalau login gagal
  const [loading, setLoading] = useState(false)    // true = lagi nunggu jawaban Supabase

  // Function yang jalan pas form di-submit (tombol Masuk ditekan).
  // async = di dalamnya ada "await" (nunggu jawaban dari internet).
  async function handleSubmit(e) {
    e.preventDefault() // cegah browser reload halaman (kebiasaan bawaan form)
    setPesanError('')
    setLoading(true)

    // Ada "@" -> email, langsung ke Supabase. Selain itu -> nomor HP, lewat server (lihat aksi.js).
    let salah = ''
    if (idKaryawan.includes('@')) {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithPassword({ email: idKaryawan.trim(), password })
      if (error) salah = 'Nomor HP/email atau password salah.'
    } else {
      const { error } = await masukPakaiTelepon(idKaryawan, password)
        .catch(() => ({ error: 'Nggak bisa nyambung ke server. Cek internet kamu.' }))
      if (error) salah = error
    }

    setLoading(false)
    if (salah) {
      setPesanError(salah)
      return // stop di sini, jangan pindah halaman
    }

    router.push('/home')
    router.refresh() // minta server baca ulang cookie sesi yang baru
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-6 py-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-accent text-on-accent">
            <Check size={20} strokeWidth={3.5} />
          </div>
          <span className="text-lg font-extrabold">hadir.</span>
        </div>
        <ThemeToggle />
      </div>

      <div className="mt-16">
        <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
          Selamat datang <br />
          <span className="bg-accent px-2 text-on-accent">kembali</span> 👋
        </h1>
        <p className="mt-3 text-muted">Masuk pakai ID karyawan: nomor HP atau email kamu.</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-10 flex flex-col gap-4">
        <label className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-4 focus-within:border-accent-fg">
          <UserRound size={20} className="text-muted" />
          <input
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            placeholder="Nomor HP atau email"
            value={idKaryawan}
            onChange={(e) => setIdKaryawan(e.target.value)} // tiap ngetik, simpan ke state
            className="w-full bg-transparent outline-none placeholder:text-muted"
          />
        </label>

        <label className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-4 focus-within:border-accent-fg">
          <Lock size={20} className="text-muted" />
          <input
            type={lihatPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full bg-transparent outline-none placeholder:text-muted"
          />
          <button
            type="button"
            onClick={() => setLihatPassword(!lihatPassword)}
            className="text-muted hover:text-fg"
            aria-label="Lihat password"
          >
            {lihatPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </label>

        <button type="button" onClick={() => setInfoLupa(!infoLupa)} className="self-end text-sm font-semibold text-muted hover:text-fg">
          Lupa password?
        </button>
        {/* Akun dibikin admin, jadi reset password juga lewat admin */}
        {infoLupa && (
          <p className="rounded-2xl border border-line bg-surface p-3 text-sm text-muted">
            Minta PIC/admin outlet buat reset password kamu.
          </p>
        )}

        {/* Muncul cuma kalau pesanError ada isinya */}
        {pesanError && <p className="text-sm font-semibold text-red-500">{pesanError}</p>}

        <Button type="submit" className="mt-4" disabled={loading}>
          {loading ? 'Ngecek...' : 'Masuk'}
        </Button>
      </form>

      <p className="mt-auto pt-10 text-center text-sm text-muted">
        Belum punya akun? <span className="font-semibold text-fg underline decoration-accent-fg decoration-2 underline-offset-4">Hubungi PIC outlet</span>
      </p>
    </div>
  )
}
