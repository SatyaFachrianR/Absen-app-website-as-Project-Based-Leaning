// Function hitungan kecil buat tampilan.
// Semua di sini "pure function": input sama -> output selalu sama,
// nggak ngubah apa pun di luar dirinya. Gampang dites (lihat tests/lib.test.mjs).
//
// Aturan bisnis (telat, alpha, lembur, gaji) NGGAK ada di sini, tapi di database:
// function kalender() & rekap_gaji(). Satu aturan = satu tempat.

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

// Tanggal hari Senin di minggu itu. Contoh '2026-12-25' (Jumat) -> '2026-12-21'
export function seninMinggu(tanggal) {
  const hari = new Date(tanggal + 'T00:00:00Z').getUTCDay() // 0 = Minggu ... 6 = Sabtu
  return geserTanggal(tanggal, -((hari + 6) % 7))
}

// Rekap dari kalender (hasil function kalender() di database).
export function rekapBulan(harian) {
  // .filter(...).length = hitung berapa item yang cocok
  const hitung = (status) => harian.filter((h) => h.status === status).length

  // .reduce = jumlahin semua isi array jadi 1 angka. "total" mulai dari 0.
  return {
    hadir: hitung('hadir'),
    telat: hitung('telat'),
    izin: hitung('izin'),
    alpha: hitung('alpha'),
    menitKerja: harian.reduce((total, h) => total + hitungMenitKerja(h), 0),
    menitTelat: harian.reduce((total, h) => total + h.menit_telat, 0),
    menitLembur: harian.reduce((total, h) => total + h.menit_lembur, 0),
  }
}

// Shift berikutnya dalam putaran rotasi. Contoh daftarId [1, 2, 3]: 1 -> 2 -> 3 -> 1
export function shiftBerikutnya(shiftId, daftarId) {
  const posisi = daftarId.indexOf(shiftId)
  return daftarId[(posisi + 1) % daftarId.length] // % = sisa bagi, bikin muter balik ke awal
}

// Bikin jadwal rotasi buat beberapa minggu ke depan.
// jadwal = { idKaryawan: idShift } di minggu "mulai". Hasilnya baris siap simpan ke jadwal_shift.
export function susunRotasi({ jadwal, daftarShiftId, mulai, jumlahMinggu }) {
  const baris = []
  let sekarang = jadwal
  for (let i = 1; i <= jumlahMinggu; i++) {
    const minggu = geserTanggal(mulai, i * 7)
    const berikutnya = {}
    for (const [karyawanId, shiftId] of Object.entries(sekarang)) {
      berikutnya[karyawanId] = shiftBerikutnya(shiftId, daftarShiftId)
      baris.push({ karyawan_id: karyawanId, minggu_mulai: minggu, shift_id: berikutnya[karyawanId] })
    }
    sekarang = berikutnya
  }
  return baris
}

// Perlu ditampilin pengingat absen? Mulai 30 menit sebelum shift, sampai dia absen.
// Balikin '' kalau nggak perlu.
export function pesanPengingat(status, sekarang) {
  const { shift, absen, tanggal, hari_kerja } = status
  if (absen || !shift || !hari_kerja) return ''
  const mulai = new Date(`${tanggal}T${shift.jam_masuk}+07:00`)
  const menitLagi = Math.ceil((mulai - sekarang) / 60000)
  if (menitLagi > 30) return ''
  if (menitLagi > 0) return `Shift mulai ${menitLagi} menit lagi. Jangan lupa absen masuk.`
  return 'Shift kamu udah mulai, tapi kamu belum absen masuk.'
}
