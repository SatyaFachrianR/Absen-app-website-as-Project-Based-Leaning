'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import Button from '../../../../components/Button.jsx'
import Card from '../../../../components/Card.jsx'
import Isian from '../../../../components/Isian.jsx'
import Pesan from '../../../../components/Pesan.jsx'
import { useSimpan } from '../../../../hooks/useSimpan.js'
import { createClient } from '../../../../lib/supabase/client.js'
import { formatJamShift } from '../../../../lib/waktu.js'

const namaHari = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] // urutan ISO: 1 = Senin
const shiftKosong = { nama: '', jam_masuk: '07:00', jam_pulang: '15:00', toleransi_menit: 5, hari_kerja: [1, 2, 3, 4, 5, 6] }

export default function ShiftView({ shift }) {
  const { loading, pesan, simpan } = useSimpan()
  const [edit, setEdit] = useState(null) // shift yang lagi diedit. Nggak punya id = shift baru

  async function handleSubmit(e) {
    e.preventDefault()
    const { id, nama, jam_masuk, jam_pulang, toleransi_menit, hari_kerja } = edit
    const baris = { nama: nama.trim(), jam_masuk, jam_pulang, toleransi_menit: Number(toleransi_menit), hari_kerja }
    const sukses = await simpan(async () => {
      if (hari_kerja.length === 0) return { error: 'Pilih minimal 1 hari kerja.' }
      if (jam_masuk === jam_pulang) return { error: 'Jam masuk & pulang nggak boleh sama.' }
      const tabel = createClient().from('shift')
      return id ? tabel.update(baris).eq('id', id).select('id') : tabel.insert(baris).select('id')
    }, 'Shift tersimpan.')
    if (sukses) setEdit(null)
  }

  const ubah = (kolom) => (e) => setEdit({ ...edit, [kolom]: e.target.value })
  const ubahHari = (h) =>
    setEdit({
      ...edit,
      hari_kerja: edit.hari_kerja.includes(h) ? edit.hari_kerja.filter((x) => x !== h) : [...edit.hari_kerja, h].sort(),
    })

  return (
    <section className="mt-4 flex flex-col gap-3">
      <p className="font-bold">Daftar shift</p>
      {shift.map((s) => (
        <Card key={s.id} className="flex items-center justify-between !p-4">
          <div>
            <p className="font-semibold">{s.nama}</p>
            <p className="text-xs text-muted">
              {formatJamShift(s.jam_masuk)}–{formatJamShift(s.jam_pulang)} · toleransi {s.toleransi_menit} mnt · {s.hari_kerja.map((h) => namaHari[h - 1]).join(' ')}
            </p>
          </div>
          <button
            onClick={() => setEdit({ ...s, jam_masuk: formatJamShift(s.jam_masuk), jam_pulang: formatJamShift(s.jam_pulang) })}
            className="text-sm font-semibold text-accent-fg"
          >
            Edit
          </button>
        </Card>
      ))}
      <Pesan pesan={pesan} />

      {edit ? (
        <Card>
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <p className="font-bold">{edit.id ? 'Edit shift' : 'Shift baru'}</p>
            <Isian label="Nama shift" value={edit.nama} onChange={ubah('nama')} placeholder="Shift Malam" required />
            <div className="grid grid-cols-2 gap-3">
              <Isian label="Jam masuk" type="time" value={edit.jam_masuk} onChange={ubah('jam_masuk')} required />
              <Isian label="Jam pulang" type="time" value={edit.jam_pulang} onChange={ubah('jam_pulang')} required />
            </div>
            {edit.jam_pulang < edit.jam_masuk && <p className="text-xs text-muted">Shift malam: pulangnya besok paginya.</p>}
            <Isian label="Toleransi telat (menit)" type="number" min={0} max={120} value={edit.toleransi_menit} onChange={ubah('toleransi_menit')} required />
            <div className="grid grid-cols-7 gap-1">
              {namaHari.map((nama, i) => (
                <button
                  key={nama}
                  type="button"
                  aria-pressed={edit.hari_kerja.includes(i + 1)}
                  onClick={() => ubahHari(i + 1)}
                  className={`rounded-xl py-2 text-xs font-semibold ${edit.hari_kerja.includes(i + 1) ? 'bg-fg text-bg' : 'border border-line text-muted'}`}
                >
                  {nama}
                </button>
              ))}
            </div>
            <Button type="submit" disabled={loading}>Simpan shift</Button>
            <Button type="button" variant="ghost" onClick={() => setEdit(null)}>Batal</Button>
          </form>
        </Card>
      ) : (
        <Button variant="outline" onClick={() => setEdit(shiftKosong)}><Plus size={18} /> Tambah shift</Button>
      )}
    </section>
  )
}
