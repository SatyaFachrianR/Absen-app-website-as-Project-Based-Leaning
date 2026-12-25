'use client'

import { useState } from 'react'
import { Pencil } from 'lucide-react'
import Button from '../../../../../components/Button.jsx'
import Card from '../../../../../components/Card.jsx'
import Isian from '../../../../../components/Isian.jsx'
import KartuHari from '../../../../../components/KartuHari.jsx'
import Pesan from '../../../../../components/Pesan.jsx'
import PilihBulan from '../../../../../components/PilihBulan.jsx'
import { useSimpan } from '../../../../../hooks/useSimpan.js'
import { createClient } from '../../../../../lib/supabase/client.js'
import { rapihinTelepon } from '../../../../../lib/telepon.js'
import { formatJam, tanggalHariIni } from '../../../../../lib/waktu.js'
import { gantiPassword } from '../aksi.js'

export default function DetailView({ karyawan, shift, harian, bulan }) {
  const data = useSimpan()
  const sandi = useSimpan()
  const koreksi = useSimpan()
  const [hari, setHari] = useState(null) // hari yang lagi dikoreksi: { tanggal, masuk, pulang }

  function simpanData(e) {
    e.preventDefault()
    const isian = Object.fromEntries(new FormData(e.currentTarget))
    const telepon = isian.telepon.trim() ? rapihinTelepon(isian.telepon) : null
    data.simpan(async () => {
      if (isian.telepon.trim() && !telepon) return { error: 'Nomor HP nggak valid. Contoh: 0812 3456 7890.' }
      const hasil = await createClient()
        .from('karyawan')
        .update({ nama: isian.nama.trim(), telepon, shift_id: Number(isian.shift_id), upah_harian: Number(isian.upah_harian) })
        .eq('id', karyawan.id)
        .select('id')
      // 23505 = kode Postgres buat "melanggar unique"
      return hasil.error?.code === '23505' ? { error: 'Nomor HP itu udah dipakai karyawan lain.' } : hasil
    }, 'Data karyawan tersimpan.')
  }

  async function simpanPassword(e) {
    e.preventDefault()
    const form = e.currentTarget
    const password = new FormData(form).get('password')
    if (await sandi.simpan(() => gantiPassword(karyawan.id, password), 'Password diganti. Kasih tau orangnya.')) form.reset()
  }

  async function simpanKoreksi(e) {
    e.preventDefault()
    const isian = Object.fromEntries(new FormData(e.currentTarget))
    const sukses = await koreksi.simpan(() => createClient().rpc('koreksi_absen', {
      p_karyawan: karyawan.id,
      p_tanggal: isian.tanggal,
      p_masuk: isian.masuk,
      p_pulang: isian.pulang || null, // kosong = belum pulang
      p_alasan: isian.alasan,
    }), 'Absen dikoreksi. Telat & lembur dihitung ulang.')
    if (sukses) setHari(null)
  }

  return (
    <>
      <Card>
        <form onSubmit={simpanData} className="flex flex-col gap-3">
          <p className="font-bold">Data karyawan</p>
          <p className="text-sm text-muted">{karyawan.email}</p>
          <Isian label="Nama" name="nama" defaultValue={karyawan.nama} minLength={2} required />
          <Isian label="Nomor HP (buat login)" name="telepon" type="tel" defaultValue={karyawan.telepon ? '+' + karyawan.telepon : ''} placeholder="0812 3456 7890" />
          <div className="grid grid-cols-2 gap-3">
            <Isian label="Shift dasar" name="shift_id" defaultValue={karyawan.shift_id ?? undefined}>
              {shift.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
            </Isian>
            <Isian label="Upah per hari (Rp)" name="upah_harian" type="number" min={0} step={1000} defaultValue={Number(karyawan.upah_harian)} required />
          </div>
          <Pesan pesan={data.pesan} />
          <Button type="submit" disabled={data.loading}>Simpan data</Button>
        </form>
      </Card>

      <Card>
        <form onSubmit={simpanPassword} className="flex flex-col gap-3">
          <p className="font-bold">Lupa password?</p>
          <Isian label="Password baru (min. 8 huruf)" name="password" minLength={8} autoComplete="new-password" required />
          <Pesan pesan={sandi.pesan} />
          <Button type="submit" variant="outline" disabled={sandi.loading}>Ganti password</Button>
        </form>
      </Card>

      <PilihBulan alamat={`/admin/karyawan/${karyawan.id}`} bulan={bulan} />
      <Pesan pesan={koreksi.pesan} />

      {hari ? (
        <Card>
          {/* key: ganti hari -> form dibikin ulang, isinya ikut hari yang baru dipilih */}
          <form key={hari.tanggal} onSubmit={simpanKoreksi} className="flex flex-col gap-3">
            <p className="font-bold">Koreksi absen</p>
            <Isian label="Tanggal shift" name="tanggal" type="date" defaultValue={hari.tanggal} max={tanggalHariIni()} required />
            <div className="grid grid-cols-2 gap-3">
              <Isian label="Jam masuk" name="masuk" type="time" defaultValue={hari.masuk} required />
              <Isian label="Jam pulang" name="pulang" type="time" defaultValue={hari.pulang} />
            </div>
            <Isian label="Alasan (kecatat & bisa dilihat karyawan)" name="alasan" minLength={5} required />
            <Button type="submit" disabled={koreksi.loading}>Simpan koreksi</Button>
            <Button type="button" variant="ghost" onClick={() => setHari(null)}>Batal</Button>
          </form>
        </Card>
      ) : (
        <Button variant="outline" onClick={() => setHari({ tanggal: tanggalHariIni(), masuk: '', pulang: '' })}>
          <Pencil size={16} /> Isi / koreksi absen
        </Button>
      )}

      <div className="flex flex-col gap-3">
        {harian.map((h) => (
          <KartuHari key={h.tanggal} h={h}>
            <button
              onClick={() => {
                setHari({
                  tanggal: h.tanggal,
                  masuk: h.jam_masuk ? formatJam(h.jam_masuk) : '',
                  pulang: h.jam_pulang ? formatJam(h.jam_pulang) : '',
                })
                window.scrollTo({ top: 0 })
              }}
              className="mt-3 text-sm font-semibold text-accent-fg"
            >
              Koreksi
            </button>
          </KartuHari>
        ))}
        {harian.length === 0 && <p className="py-10 text-center text-muted">Belum ada data.</p>}
      </div>
    </>
  )
}
