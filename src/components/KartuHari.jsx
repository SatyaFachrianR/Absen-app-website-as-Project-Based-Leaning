import Card from './Card.jsx'
import StatusBadge from './StatusBadge.jsx'
import { formatDurasi, formatJam, formatTanggal } from '../lib/waktu.js'
import { hitungMenitKerja } from '../lib/rekap.js'

const teksOffline = { pending: 'nunggu dicek', ok: 'disetujui', tolak: 'ditolak, pakai jam server' }
const teksLembur = { pending: 'nunggu disetujui', ok: 'disetujui', tolak: 'ditolak' }

// Kartu 1 hari dari kalender. Dipakai Riwayat (karyawan) & detail karyawan (admin).
// "h" = 1 baris hasil function kalender() di database.
export default function KartuHari({ h, children }) {
  const menitKerja = hitungMenitKerja(h)

  // Kumpulin catatan yang ada aja, yang kosong dibuang sama .filter(Boolean)
  const catatan = [
    h.menit_telat > 0 && `Telat ${h.menit_telat} mnt`,
    h.menit_lembur > 0 && `Lembur ${h.menit_lembur} mnt (${teksLembur[h.lembur_status]})`,
    h.di_luar_radius && `Di luar radius (${Math.max(h.jarak_masuk_meter ?? 0, h.jarak_pulang_meter ?? 0)} m)`,
    h.offline_status && `Masuk offline (${teksOffline[h.offline_status]})`,
    h.pulang_offline && 'Pulang offline',
    h.tutup_otomatis && 'Lupa pulang, ditutup otomatis',
    h.catatan_koreksi && `Dikoreksi admin: ${h.catatan_koreksi}`,
  ].filter(Boolean)

  const penjelasan = {
    izin: `Disetujui (${h.jenis})`,
    libur: h.keterangan,
    alpha: 'Hari kerja tanpa absen & tanpa izin',
  }

  return (
    <Card className="!p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-bold">{formatTanggal(h.tanggal)}</p>
          {h.absensi_id && <p className="text-xs text-muted">{h.shift_nama}</p>}
        </div>
        <StatusBadge status={h.status} />
      </div>

      {h.absensi_id ? (
        <>
          <div className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3 text-sm">
            <div>
              <p className="text-muted">Masuk</p>
              <p className="font-semibold">{formatJam(h.jam_masuk)}</p>
            </div>
            <div>
              <p className="text-muted">Pulang</p>
              <p className="font-semibold">{formatJam(h.jam_pulang)}</p>
            </div>
            <div>
              <p className="text-muted">Kerja</p>
              <p className="font-semibold">{menitKerja > 0 ? formatDurasi(menitKerja) : '–'}</p>
            </div>
          </div>
          {catatan.length > 0 && <p className="mt-2 text-xs text-muted">{catatan.join(' · ')}</p>}
        </>
      ) : (
        <p className="mt-2 text-sm text-muted">{penjelasan[h.status]}</p>
      )}
      {children}
    </Card>
  )
}
