import { awalBulanIni, tanggalHariIni, tanggalWIB } from './waktu.js'
import { susunHarian } from './rekap.js'

// Penghubung: siapin semua tanggal yang dibutuhin susunHarian() buat BULAN INI.
// Dipakai Beranda & Riwayat biar hitungannya sama persis.
export function harianBulanIni({ profil, absensi, pengajuan }) {
  const hariIni = tanggalHariIni()
  const bergabung = tanggalWIB(profil.created_at)
  const awalBulan = awalBulanIni()

  // Hitung mulai dari tanggal yang lebih akhir: awal bulan atau tanggal bergabung.
  // Biar karyawan baru nggak dianggap alpha di hari sebelum dia kerja.
  const awal = bergabung > awalBulan ? bergabung : awalBulan

  return susunHarian({
    absensi,
    pengajuan,
    hariKerja: profil.shift?.hari_kerja ?? [], // ?? = kalau kosong, pakai []
    awal,
    akhir: hariIni,
    hariIni,
  })
}
