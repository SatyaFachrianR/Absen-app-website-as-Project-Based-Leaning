'use client'

import { useEffect, useState } from 'react'
import { Bell } from 'lucide-react'
import { cekNotifikasi, matiinNotifikasi, nyalainNotifikasi } from '../lib/notifikasi.js'

const keterangan = {
  ditolak: 'Izin notifikasi diblokir. Buka setelan browser buat ngizinin.',
  'nggak-bisa': 'Belum bisa di browser ini. Di iPhone, install dulu app-nya ke layar utama.',
}

export default function SaklarNotifikasi() {
  const [status, setStatus] = useState('cek')
  const [error, setError] = useState('')

  useEffect(() => {
    cekNotifikasi().then(setStatus).catch(() => setStatus('nggak-bisa'))
  }, [])

  async function ganti() {
    const sebelumnya = status
    setError('')
    setStatus('cek') // matiin tombolnya selama proses
    try {
      setStatus(await (sebelumnya === 'nyala' ? matiinNotifikasi() : nyalainNotifikasi()))
    } catch {
      setError('Gagal ngubah notifikasi. Coba lagi.')
      setStatus(sebelumnya)
    }
  }

  const nyala = status === 'nyala'
  return (
    <div>
      <button
        role="switch"
        aria-checked={nyala}
        onClick={ganti}
        disabled={status !== 'nyala' && status !== 'mati'}
        className="flex w-full items-center gap-3 rounded-2xl p-3 text-left hover:bg-bg disabled:opacity-60"
      >
        <Bell size={18} />
        <span className="font-medium">Notifikasi HP</span>
        <span className={`ml-auto flex h-7 w-12 items-center rounded-full p-1 transition ${nyala ? 'bg-accent' : 'bg-line'}`}>
          <span className={`h-5 w-5 rounded-full bg-ink transition ${nyala ? 'translate-x-5' : ''}`} />
        </span>
      </button>
      {(error || keterangan[status]) && <p className="px-3 pb-2 text-sm text-muted">{error || keterangan[status]}</p>}
    </div>
  )
}
