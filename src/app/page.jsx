'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Check } from 'lucide-react'

// Halaman pembuka: tampil logo 2 detik, lalu pindah ke Login
export default function Splash() {
  const router = useRouter() // alat buat pindah halaman lewat kode

  useEffect(() => {
    // setTimeout = "jalankan function ini setelah 2000 milidetik (2 detik)"
    const timer = setTimeout(() => router.push('/login'), 2000)
    // Bersih-bersih: kalau halaman ditutup duluan, batalin timer-nya
    return () => clearTimeout(timer)
  }, [router])

  return (
    <div className="grid min-h-screen place-items-center bg-ink text-white">
      <div className="flex flex-col items-center gap-5">
        <div className="grid h-24 w-24 animate-pulse place-items-center rounded-[2rem] bg-accent text-on-accent">
          <Check size={52} strokeWidth={3.5} />
        </div>
        <div className="text-center">
          <h1 className="text-4xl font-extrabold tracking-tight">hadir.</h1>
          <p className="mt-1 text-sm text-white/50">Absen outlet, tanpa ribet</p>
        </div>
      </div>
      <p className="absolute bottom-8 text-xs text-white/30">v0.2 · Cabang 3 (Backend)</p>
    </div>
  )
}
