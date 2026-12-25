'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

// Custom hook = function yang ngebungkus state + logika, biar bisa dipakai banyak komponen.
// Semua form admin polanya sama: kirim -> tampilin error/sukses -> ambil ulang data.
//
// simpan(kerja, pesanSukses): "kerja" = function async yang balikin { error, data }.
//   - query Supabase pakai .select() di ujungnya: kalau RLS nolak, hasilnya BUKAN error
//     tapi 0 baris. Makanya data kosong juga dianggap gagal.
export function useSimpan() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [pesan, setPesan] = useState(null) // { teks, gagal }

  async function simpan(kerja, pesanSukses = 'Tersimpan.') {
    setPesan(null)
    setLoading(true)
    let salah = ''
    try {
      const { error, data } = await kerja()
      if (error) salah = error.message ?? error
      else if (Array.isArray(data) && data.length === 0) salah = 'Nggak ada yang berubah. Kamu admin bukan?'
    } catch {
      salah = 'Nggak bisa nyambung ke server. Cek internet kamu.'
    }
    setLoading(false)
    setPesan({ teks: salah || pesanSukses, gagal: Boolean(salah) })
    if (!salah) router.refresh() // minta server ambil ulang data
    return !salah
  }

  return { loading, pesan, simpan }
}
