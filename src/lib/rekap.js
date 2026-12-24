// Function hitungan buat ditampilin (jam kerja & rekap bulanan).
// Semua function di sini "pure function": input sama -> output selalu sama,
// nggak ngubah apa pun di luar dirinya. Gampang dites & dipakai ulang.

const SEHARI = 24 * 60 * 60 * 1000 // 1 hari dalam milidetik

// Lama kerja 1 hari, dalam menit. Belum absen pulang -> 0.
export function hitungMenitKerja(absen) {
  if (!absen.jam_masuk || !absen.jam_pulang) return 0
  const selisihMs = new Date(absen.jam_pulang) - new Date(absen.jam_masuk)
  return Math.round(selisihMs / 60000) // 60000 ms = 1 menit
}

// Jumlah hari dari tanggal mulai sampai selesai (dua-duanya dihitung).
// Contoh: '2026-12-02' s/d '2026-12-04' -> 3 hari
export function hitungJumlahHari(mulai, selesai) {
  return Math.round((Date.parse(selesai) - Date.parse(mulai)) / SEHARI) + 1
}

// Berapa hari pengajuan yang udah disetujui jatuh di antara awal & akhir periode.
// Tanggal format 'YYYY-MM-DD' bisa dibandingin langsung kayak teks:
// '2026-11-30' < '2026-12-01' itu true.
function hariIzinDalamPeriode(pengajuan, awal, akhir) {
  const mulai = pengajuan.tgl_mulai > awal ? pengajuan.tgl_mulai : awal
  const selesai = pengajuan.tgl_selesai < akhir ? pengajuan.tgl_selesai : akhir
  if (mulai > selesai) return 0 // nggak ada yang nyentuh periode ini
  return hitungJumlahHari(mulai, selesai)
}

// Rekap 1 periode (biasanya bulan ini).
// daftarAbsen & daftarPengajuan = array dari database.
export function rekapBulan(daftarAbsen, daftarPengajuan, awal, akhir) {
  // .filter(...).length = hitung berapa item yang cocok
  const hadir = daftarAbsen.filter((a) => a.status === 'hadir').length
  const telat = daftarAbsen.filter((a) => a.status === 'telat').length
  const alpha = daftarAbsen.filter((a) => a.status === 'alpha').length

  // .reduce = jumlahin semua isi array jadi 1 angka. "total" mulai dari 0.
  const izin = daftarPengajuan
    .filter((p) => p.status === 'ok')
    .reduce((total, p) => total + hariIzinDalamPeriode(p, awal, akhir), 0)

  const menitKerja = daftarAbsen.reduce((total, a) => total + hitungMenitKerja(a), 0)
  const menitTelat = daftarAbsen.reduce((total, a) => total + a.menit_telat, 0)
  const menitLembur = daftarAbsen.reduce((total, a) => total + a.menit_lembur, 0)

  return { hadir, telat, izin, alpha, menitKerja, menitTelat, menitLembur }
}
