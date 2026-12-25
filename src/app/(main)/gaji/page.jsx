import Card from '../../../components/Card.jsx'
import PilihBulan from '../../../components/PilihBulan.jsx'
import { ambilGajiSendiri, ambilPengaturan } from '../../../lib/data.js'
import { bulanIni, cekBulan, formatDurasi } from '../../../lib/waktu.js'
import { formatRupiah } from '../../../lib/uang.js'

// Slip gaji. Nggak ada tombol/state di sini, jadi cukup Server Component
// (nggak perlu 'use client', nggak ada JavaScript yang dikirim ke HP buat halaman ini).
export default async function GajiPage({ searchParams }) {
  const { bulan: teksBulan } = await searchParams
  const bulan = cekBulan(teksBulan)
  const [{ hitungan, slip }, aturan] = await Promise.all([ambilGajiSendiri(bulan), ambilPengaturan()])

  // Udah ditutup admin -> angka resmi. Belum -> perkiraan dari absen sejauh ini.
  const g = slip ?? hitungan
  const hariDibayar = g.hari_hadir + g.hari_izin_dibayar

  const baris = [
    { label: 'Upah pokok', ket: `${hariDibayar} hari × ${formatRupiah(g.upah_harian)}`, nilai: formatRupiah(g.gaji_pokok) },
    { label: 'Lembur disetujui', ket: `${formatDurasi(g.menit_lembur)} × ${formatRupiah(aturan.upah_lembur_per_jam)}/jam`, nilai: '+ ' + formatRupiah(g.upah_lembur) },
    { label: 'Potongan telat', ket: `${g.menit_telat} mnt × ${formatRupiah(aturan.potongan_telat_per_menit)}, maks upah sehari`, nilai: '− ' + formatRupiah(g.potongan_telat) },
  ]
  const hari = [['Hadir', g.hari_hadir], ['Sakit/cuti', g.hari_izin_dibayar], ['Izin', g.hari_izin], ['Alpha', g.hari_alpha]]

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-extrabold">Slip Gaji</h1>
      <PilihBulan alamat="/gaji" bulan={bulan} />

      <div className="rounded-3xl bg-ink p-6 text-white">
        <p className="text-sm text-white/60">{slip ? 'Slip resmi' : bulan === bulanIni() ? 'Perkiraan sampai hari ini' : 'Perkiraan, belum ditutup admin'}</p>
        <p className="mt-1 text-4xl font-extrabold tracking-tight">{formatRupiah(g.total)}</p>
        {!slip && g.menit_lembur_pending > 0 && (
          <p className="mt-3 text-sm text-accent-soft">{formatDurasi(g.menit_lembur_pending)} lembur nunggu disetujui, belum dihitung.</p>
        )}
      </div>

      <Card className="flex flex-col gap-4">
        {baris.map((b) => (
          <div key={b.label} className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold">{b.label}</p>
              <p className="text-xs text-muted">{b.ket}</p>
            </div>
            <p className="shrink-0 font-semibold">{b.nilai}</p>
          </div>
        ))}
        <div className="flex justify-between border-t border-line pt-4 font-extrabold">
          <p>Total</p>
          <p>{formatRupiah(g.total)}</p>
        </div>
      </Card>

      <Card className="grid grid-cols-4 text-center">
        {hari.map(([label, angka]) => (
          <div key={label}>
            <p className="text-2xl font-extrabold">{angka}</p>
            <p className="text-xs text-muted">{label}</p>
          </div>
        ))}
      </Card>
      <p className="text-xs text-muted">Yang dibayar: hari hadir, sakit, dan cuti yang disetujui. Izin, alpha, dan hari libur nggak dibayar.</p>
    </div>
  )
}
