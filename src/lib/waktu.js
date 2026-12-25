// Kumpulan function kecil buat ngurus tanggal & jam.
// Semua pakai zona WIB, karena server Next/Supabase jalan pakai jam UTC
// (UTC = jam dunia, 7 jam di belakang WIB).

const ZONA = 'Asia/Jakarta'

// Tanggal hari ini versi WIB, format 'YYYY-MM-DD' (contoh '2026-12-24').
// 'en-CA' dipakai cuma karena formatnya pas YYYY-MM-DD, sama kayak kolom "tanggal" di database.
export function tanggalHariIni() {
  return new Date().toLocaleDateString('en-CA', { timeZone: ZONA })
}

// Timestamp dari database (contoh created_at) -> tanggal WIB 'YYYY-MM-DD'
export function tanggalWIB(waktu) {
  return new Date(waktu).toLocaleDateString('en-CA', { timeZone: ZONA })
}

// Timestamp dari database -> '07:02'. Kalau kosong -> '--:--'
export function formatJam(waktu) {
  if (!waktu) return '--:--'
  return new Date(waktu).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: ZONA })
}

// '07:00:00' (kolom time di database) -> '07:00'
export function formatJamShift(jam) {
  return jam ? jam.slice(0, 5) : '--:--'
}

// '2026-12-07' -> 'Sen, 7 Des 2026'
export function formatTanggal(tanggal) {
  return new Date(tanggal + 'T00:00:00+07:00').toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: ZONA,
  })
}

// 485 menit -> '8j 5m'
export function formatDurasi(menit) {
  const jam = Math.floor(menit / 60) // pembagian dibulatkan ke bawah
  const sisa = menit % 60            // % = sisa bagi
  return `${jam}j ${sisa}m`
}

// ===== Bulan, format 'YYYY-MM' (contoh '2026-12') =====

export function bulanIni() {
  return tanggalHariIni().slice(0, 7)
}

// Teks dari alamat (?bulan=...) bisa diisi apa aja sama user, jadi dicek dulu.
// Ngaco atau masa depan -> pakai bulan ini.
export function cekBulan(teks) {
  const valid = /^\d{4}-(0[1-9]|1[0-2])$/.test(teks ?? '')
  return valid && teks <= bulanIni() ? teks : bulanIni()
}

// geserBulan('2026-01', -1) -> '2025-12'
export function geserBulan(bulan, n) {
  const [tahun, bln] = bulan.split('-').map(Number)
  return new Date(Date.UTC(tahun, bln - 1 + n, 1)).toISOString().slice(0, 7)
}

// Tanggal pertama & terakhir. Hari ke-0 bulan depan = hari terakhir bulan ini.
export function rentangBulan(bulan) {
  const [tahun, bln] = bulan.split('-').map(Number)
  return { awal: bulan + '-01', akhir: new Date(Date.UTC(tahun, bln, 0)).toISOString().slice(0, 10) }
}

// '2026-12' -> 'Desember 2026'
export function namaBulan(bulan) {
  return new Date(bulan + '-01T00:00:00+07:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: ZONA })
}
