// Function hitungan buat ditampilin (jam kerja, rekap bulanan, daftar harian).
// Semua function di sini "pure function": input sama -> output selalu sama,
// nggak ngubah apa pun di luar dirinya. Gampang dites & dipakai ulang.

const SEHARI = 24 * 60 * 60 * 1000 // 1 hari dalam milidetik

// Lama kerja 1 hari, dalam menit. Belum absen pulang -> 0.
export function hitungMenitKerja(absen) {
  if (!absen?.jam_masuk || !absen?.jam_pulang) return 0
  const selisihMs = new Date(absen.jam_pulang) - new Date(absen.jam_masuk)
  return Math.round(selisihMs / 60000) // 60000 ms = 1 menit
}

// Jumlah hari dari tanggal mulai sampai selesai (dua-duanya dihitung).
// Contoh: '2026-12-02' s/d '2026-12-04' -> 3 hari
export function hitungJumlahHari(mulai, selesai) {
  return Math.round((Date.parse(selesai) - Date.parse(mulai)) / SEHARI) + 1
}

// Geser tanggal 'YYYY-MM-DD' sebanyak n hari. Contoh geserTanggal('2026-12-01', -1) -> '2026-11-30'
export function geserTanggal(tanggal, n) {
  return new Date(Date.parse(tanggal) + n * SEHARI).toISOString().slice(0, 10)
}

// Hari ke berapa dalam minggu, format ISO: 1 = Senin ... 7 = Minggu
export function hariKe(tanggal) {
  const hari = new Date(tanggal + 'T00:00:00Z').getUTCDay() // 0 = Minggu
  return hari === 0 ? 7 : hari
}

// Shift malam = jam pulang lebih kecil dari jam masuk (contoh 22:00 - 06:00).
// Jam format 'HH:MM:SS' bisa dibandingin kayak teks.
export function shiftMalam(shift) {
  return Boolean(shift && shift.jam_pulang < shift.jam_masuk)
}

// Absen yang lagi "aktif" buat tombol Masuk/Pulang.
// Biasanya absen hari ini. Khusus shift malam: absen kemarin yang belum pulang.
// Aturannya sama persis kayak function absen_pulang() di database.
export function cariAbsenAktif(absensi, shift, hariIni) {
  const hari = absensi.find((a) => a.tanggal === hariIni)
  if (hari) return hari
  if (shiftMalam(shift)) {
    const kemarin = geserTanggal(hariIni, -1)
    const belumPulang = absensi.find((a) => a.tanggal === kemarin && !a.jam_pulang)
    if (belumPulang) return belumPulang
  }
  return null
}

// Susun daftar harian dari tanggal "awal" sampai "akhir" (terbaru di atas).
// Tiap hari jadi salah satu dari:
//   - ada absen          -> status ikut absen (hadir/telat)
//   - ada izin disetujui -> 'izin'
//   - hari kerja yang udah lewat (sebelum hari ini) tanpa dua-duanya -> 'alpha'
//   - selain itu (libur / hari ini belum absen / masa depan) -> nggak dimasukin
export function susunHarian({ absensi, pengajuan, hariKerja, awal, akhir, hariIni }) {
  const izinOk = pengajuan.filter((p) => p.status === 'ok')
  const hasil = []

  // Loop mundur dari "akhir" ke "awal"
  for (let t = akhir; t >= awal; t = geserTanggal(t, -1)) {
    const absen = absensi.find((a) => a.tanggal === t)
    if (absen) {
      hasil.push({ tanggal: t, status: absen.status, absen })
      continue // lanjut ke tanggal berikutnya
    }

    const izin = izinOk.find((p) => p.tgl_mulai <= t && t <= p.tgl_selesai)
    if (izin) {
      hasil.push({ tanggal: t, status: 'izin', jenis: izin.jenis })
      continue
    }

    if (t < hariIni && hariKerja.includes(hariKe(t))) {
      hasil.push({ tanggal: t, status: 'alpha' })
    }
  }
  return hasil
}

// Rekap dari daftar harian: hitung tiap status + total menit.
export function rekapBulan(harian) {
  // .filter(...).length = hitung berapa item yang cocok
  const hitung = (status) => harian.filter((h) => h.status === status).length
  const daftarAbsen = harian.filter((h) => h.absen).map((h) => h.absen)

  // .reduce = jumlahin semua isi array jadi 1 angka. "total" mulai dari 0.
  return {
    hadir: hitung('hadir'),
    telat: hitung('telat'),
    izin: hitung('izin'),
    alpha: hitung('alpha'),
    menitKerja: daftarAbsen.reduce((total, a) => total + hitungMenitKerja(a), 0),
    menitTelat: daftarAbsen.reduce((total, a) => total + a.menit_telat, 0),
    menitLembur: daftarAbsen.reduce((total, a) => total + a.menit_lembur, 0),
  }
}
