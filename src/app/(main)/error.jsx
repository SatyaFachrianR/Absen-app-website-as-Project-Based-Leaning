'use client'

import { RotateCcw } from 'lucide-react'
import Button from '../../components/Button.jsx'

// error.jsx = tampilan cadangan kalau halaman di (main) gagal,
// misal internet putus pas ambil data dari Supabase.
// Next yang ngirim "error" & "retry" (coba render ulang).
export default function ErrorHalaman({ error, retry }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <p className="text-2xl font-extrabold">Waduh, gagal muat data</p>
      <p className="text-sm text-muted">{error.message}</p>
      <Button variant="outline" className="!w-auto" onClick={() => retry()}>
        <RotateCcw size={18} /> Coba lagi
      </Button>
    </div>
  )
}
