'use client'

import Link from 'next/link'
import { Trash2 } from 'lucide-react'
import Button from '../../../../components/Button.jsx'
import Card from '../../../../components/Card.jsx'
import Isian from '../../../../components/Isian.jsx'
import Pesan from '../../../../components/Pesan.jsx'
import { useSimpan } from '../../../../hooks/useSimpan.js'
import { createClient } from '../../../../lib/supabase/client.js'
import { formatTanggal } from '../../../../lib/waktu.js'

export default function LiburView({ tahun, libur }) {
  const { loading, pesan, simpan } = useSimpan()

  async function tambah(e) {
    e.preventDefault()
    const form = e.currentTarget
    const { tanggal, nama } = Object.fromEntries(new FormData(form))
    const sukses = await simpan(async () => {
      const hasil = await createClient().from('libur').insert({ tanggal, nama: nama.trim() }).select('tanggal')
      return hasil.error?.code === '23505' ? { error: 'Tanggal itu udah ada di daftar.' } : hasil
    }, 'Hari libur ditambah.')
    if (sukses) form.reset()
  }

  const hapus = (l) => {
    if (!window.confirm(`Hapus ${l.nama}? Tanggal itu balik jadi hari kerja.`)) return
    simpan(() => createClient().from('libur').delete().eq('tanggal', l.tanggal).select('tanggal'), 'Hari libur dihapus.')
  }

  return (
    <>
      <div className="flex items-center justify-between text-sm font-semibold">
        <Link href={`/admin/libur?tahun=${tahun - 1}`} className="text-muted">‹ {tahun - 1}</Link>
        <p className="text-base font-bold">Libur {tahun}</p>
        <Link href={`/admin/libur?tahun=${tahun + 1}`} className="text-muted">{tahun + 1} ›</Link>
      </div>

      <Card>
        <form onSubmit={tambah} className="flex flex-col gap-3">
          <Isian label="Tanggal" name="tanggal" type="date" required />
          <Isian label="Nama libur" name="nama" placeholder="Tahun Baru" required />
          <Button type="submit" disabled={loading}>Tambah libur</Button>
        </form>
      </Card>
      <Pesan pesan={pesan} />

      <Card className="flex flex-col divide-y divide-line !p-0">
        {libur.map((l) => (
          <div key={l.tanggal} className="flex items-center justify-between px-4 py-3">
            <div>
              <p className="font-semibold">{l.nama}</p>
              <p className="text-xs text-muted">{formatTanggal(l.tanggal)}</p>
            </div>
            <button onClick={() => hapus(l)} disabled={loading} aria-label={`Hapus ${l.nama}`} className="p-2 text-red-500"><Trash2 size={18} /></button>
          </div>
        ))}
        {libur.length === 0 && <p className="p-6 text-center text-sm text-muted">Belum ada hari libur di {tahun}.</p>}
      </Card>
    </>
  )
}
