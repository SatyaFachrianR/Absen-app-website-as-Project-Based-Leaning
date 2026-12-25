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

// Tanggal 1 bulan ini, contoh '2026-12-01'.
// .slice(0, 8) ambil 8 huruf pertama: '2026-12-'
export function awalBulanIni() {
  return tanggalHariIni().slice(0, 8) + '01'
}

// Contoh hasil: 'Desember 2026'
export function namaBulanIni() {
  return new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric', timeZone: ZONA })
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
