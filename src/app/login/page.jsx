'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import Button from '../../components/Button.jsx'
import ThemeToggle from '../../components/ThemeToggle.jsx'

// Halaman Login (TAMPILAN AJA). Cek email/password beneran nanti di cabang 3.
export default function Login() {
  const router = useRouter()

  // State = "ingatan" komponen. Setiap state berubah, tampilan ikut di-update.
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [lihatPassword, setLihatPassword] = useState(false)

  // Function yang jalan pas form di-submit (tombol Masuk ditekan)
  function handleSubmit(e) {
    e.preventDefault() // cegah browser reload halaman (kebiasaan bawaan form)
    router.push('/home')  // sementara langsung masuk, belum dicek
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-6 py-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-lime text-ink">
            <Check size={20} strokeWidth={3.5} />
          </div>
          <span className="text-lg font-extrabold">hadir.</span>
        </div>
        <ThemeToggle />
      </div>

      <div className="mt-16">
        <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
          Selamat datang <br />
          <span className="bg-lime px-2 text-ink">kembali</span> 👋
        </h1>
        <p className="mt-3 text-muted">Masuk pakai akun karyawan yang dikasih HRD.</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-10 flex flex-col gap-4">
        <label className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-4 focus-within:border-lime">
          <Mail size={20} className="text-muted" />
          <input
            type="email"
            placeholder="Email karyawan"
            value={email}
            onChange={(e) => setEmail(e.target.value)} // tiap ngetik, simpan ke state
            className="w-full bg-transparent outline-none placeholder:text-muted"
          />
        </label>

        <label className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-4 focus-within:border-lime">
          <Lock size={20} className="text-muted" />
          <input
            type={lihatPassword ? 'text' : 'password'}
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

        <button type="button" className="self-end text-sm font-semibold text-muted hover:text-fg">
          Lupa password?
        </button>

        <Button type="submit" className="mt-4">Masuk</Button>
      </form>

      <p className="mt-auto pt-10 text-center text-sm text-muted">
        Belum punya akun? <span className="font-semibold text-fg underline decoration-lime decoration-2 underline-offset-4">Hubungi PIC outlet</span>
      </p>
    </div>
  )
}
