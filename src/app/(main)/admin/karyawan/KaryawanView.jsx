'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronRight, UserPlus } from 'lucide-react'
import Button from '../../../../components/Button.jsx'
import Card from '../../../../components/Card.jsx'
import Isian from '../../../../components/Isian.jsx'
import Pesan from '../../../../components/Pesan.jsx'
import { useSimpan } from '../../../../hooks/useSimpan.js'
import { tambahKaryawan } from './aksi.js'

export default function KaryawanView({ karyawan, shift }) {
  const { loading, pesan, simpan } = useSimpan()
  const [buka, setBuka] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    const form = e.currentTarget
    // FormData = ambil semua isian sekaligus dari form, pakai atribut "name" tiap input.
    // Cocok buat form panjang: nggak perlu 1 useState per kotak.
    const isian = Object.fromEntries(new FormData(form))
    if (await simpan(() => tambahKaryawan(isian), `Akun ${isian.nama} jadi. Kasih tau password awalnya.`)) {
      form.reset()
      setBuka(false)
    }
  }

  return (
    <>
      <Pesan pesan={pesan} />
      {buka ? (
        <Card>
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <p className="font-bold">Karyawan baru</p>
            <Isian label="Nama lengkap" name="nama" required />
            <Isian label="Nomor HP" name="telepon" type="tel" placeholder="0812 3456 7890" required />
            <Isian label="Email" name="email" type="email" required />
            <Isian label="Password awal (min. 8 huruf)" name="password" minLength={8} autoComplete="new-password" required />
            <div className="grid grid-cols-2 gap-3">
              <Isian label="Shift dasar" name="shift_id">
                {shift.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
              </Isian>
              <Isian label="Role" name="role">
                <option value="karyawan">Karyawan</option>
                <option value="admin">Admin</option>
              </Isian>
            </div>
            <Button type="submit" disabled={loading}>{loading ? 'Bikin akun...' : 'Bikin akun'}</Button>
            <Button type="button" variant="ghost" onClick={() => setBuka(false)}>Batal</Button>
          </form>
        </Card>
      ) : (
        <Button onClick={() => setBuka(true)}><UserPlus size={18} /> Tambah karyawan</Button>
      )}

      <Card className="flex flex-col divide-y divide-line !p-0">
        {karyawan.map((k) => (
          <Link key={k.id} href={`/admin/karyawan/${k.id}`} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{k.nama}{k.role === 'admin' && <span className="text-xs text-muted"> · admin</span>}</p>
              <p className="truncate text-xs text-muted">
                {k.telepon ? `+${k.telepon}` : 'Nomor HP belum diisi'} · {shift.find((s) => s.id === k.shift_id)?.nama ?? 'tanpa shift'}
              </p>
            </div>
            <ChevronRight size={18} className="text-muted" />
          </Link>
        ))}
      </Card>
    </>
  )
}
