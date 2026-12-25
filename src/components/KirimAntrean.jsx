'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { CloudOff } from 'lucide-react'
import { bacaAntrean, hapusAntrean, KUNCI_USER, tandaiGagal, useAntrean } from '../lib/antrean.js'
import { createClient } from '../lib/supabase/client.js'
import { formatJam } from '../lib/waktu.js'

// Dipasang di layout: tiap app dibuka atau internet nyala lagi, absen yang ngantre dikirim.
export default function KirimAntrean({ user }) {
  const router = useRouter()
  const antrean = useAntrean(user.id)
  const lagiKirim = useRef(false) // useRef = ingatan yang nggak bikin tampilan digambar ulang

  useEffect(() => {
    try {
      localStorage.setItem(KUNCI_USER, JSON.stringify({ id: user.id, nama: user.nama }))
    } catch {} // localStorage diblokir: fitur offline nggak jalan, sisanya aman

    async function kirimSemua() {
      if (lagiKirim.current) return
      lagiKirim.current = true
      let adaYangMasuk = false
      const supabase = createClient()

      // Satu-satu & berurutan: "masuk" harus nyampe duluan sebelum "pulang".
      // Cuma punya user ini. HP dipakai gantian -> punya temen nunggu dia login.
      for (const a of bacaAntrean().filter((x) => x.userId === user.id && !x.gagal)) {
        const { error, status } = await supabase.rpc('kirim_absen_offline', {
          p_jenis: a.jenis,
          p_waktu: a.waktu,
          p_jam_hp: new Date().toISOString(), // buat ngoreksi jam HP yang salah
          p_lat: a.lat,
          p_lng: a.lng,
        })
        if (!error) {
          hapusAntrean(a.id)
          adaYangMasuk = true
        } else if (status === 400) {
          tandaiGagal(a.id, error.message) // ditolak aturan database: diulang pun percuma
        } else {
          break // internet/server bermasalah: simpan, coba lagi nanti
        }
      }
      lagiKirim.current = false
      if (adaYangMasuk) router.refresh()
    }

    kirimSemua()
    window.addEventListener('online', kirimSemua)
    return () => window.removeEventListener('online', kirimSemua)
  }, [user.id, user.nama, router])

  if (antrean.length === 0) return null
  return (
    <div role="status" className="mb-5 flex flex-col gap-2 rounded-2xl border border-amber-500 p-4 text-sm">
      {antrean.map((a) => (
        <div key={a.id} className="flex items-center gap-3">
          <CloudOff size={18} className="shrink-0 text-amber-500" />
          <p className="flex-1">
            <b className="capitalize">Absen {a.jenis} {formatJam(a.waktu)}</b>{' '}
            {a.gagal ? `ditolak: ${a.gagal}` : 'kesimpen di HP. Dikirim otomatis pas ada internet.'}
          </p>
          {a.gagal && <button onClick={() => hapusAntrean(a.id)} className="font-semibold text-accent-fg">Tutup</button>}
        </div>
      ))}
    </div>
  )
}
