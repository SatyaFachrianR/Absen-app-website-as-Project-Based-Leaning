import { cache } from 'react'
import { createClient } from './supabase/server.js'
import { awalBulanIni, tanggalHariIni } from './waktu.js'
import { geserTanggal } from './rekap.js'

// Semua "ambil data dari database" dikumpulin di sini.
// File ini cuma dipakai di SERVER (page.jsx / layout.jsx tanpa 'use client').

// Siapin client + ID user yang lagi login.
// cache() = kalau dipanggil berkali-kali dalam 1 request (misal 3 query barengan),
// isinya cuma dijalanin SEKALI, sisanya pakai hasil yang sama. Hemat cek token.
const siapkan = cache(async () => {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const userId = data?.claims?.sub // sub = ID user di auth.users
  if (!userId) throw new Error('Sesi login habis, silakan login ulang.')
  return { supabase, userId }
})

// ID user login aja (dipakai form pengajuan buat ngisi karyawan_id)
export async function ambilUserId() {
  const { userId } = await siapkan()
  return userId
}

// Data diri + kantor + shift dalam 1 query.
// "kantor(nama)" = ikut ambil kolom nama dari tabel kantor lewat foreign key kantor_id.
// Pakai cache() juga, karena layout (cek admin) & halaman sama-sama butuh profil.
export const ambilProfil = cache(async () => {
  const { supabase, userId } = await siapkan()
  const { data, error } = await supabase
    .from('karyawan')
    .select('id, nama, email, role, created_at, kantor(nama), shift(nama, jam_masuk, jam_pulang, toleransi_menit, hari_kerja)')
    .eq('id', userId)
    .single() // pasti 1 baris -> hasilnya object, bukan array
  if (error) throw new Error('Gagal ambil profil: ' + error.message)
  return data
})

// Absensi bulan ini, terbaru di atas.
// Mulai dari "kemarin" kalau kemarin masih bulan lalu (tgl 1), biar absen shift malam
// yang mulai kemarin tetap kebaca buat tombol Pulang.
export async function ambilAbsensiBulanIni() {
  const { supabase, userId } = await siapkan()
  const awal = awalBulanIni()
  const kemarin = geserTanggal(tanggalHariIni(), -1)
  const dari = kemarin < awal ? kemarin : awal

  const { data, error } = await supabase
    .from('absensi')
    .select('id, tanggal, jam_masuk, jam_pulang, status, menit_telat, menit_lembur')
    .eq('karyawan_id', userId)
    .gte('tanggal', dari) // gte = greater than or equal (>=)
    .order('tanggal', { ascending: false })
  if (error) throw new Error('Gagal ambil absensi: ' + error.message)
  return data
}

// Pengajuan izin/sakit/cuti punya sendiri, terbaru di atas.
export async function ambilPengajuan() {
  const { supabase, userId } = await siapkan()
  const { data, error } = await supabase
    .from('pengajuan')
    .select('id, jenis, tgl_mulai, tgl_selesai, alasan, status, created_at')
    .eq('karyawan_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw new Error('Gagal ambil pengajuan: ' + error.message)
  return data
}

// ===== Khusus admin (RLS ngebuka semua baris kalau role = admin) =====

// Semua pengajuan + nama karyawannya
export async function ambilSemuaPengajuan() {
  const { supabase } = await siapkan()
  const { data, error } = await supabase
    .from('pengajuan')
    .select('id, jenis, tgl_mulai, tgl_selesai, alasan, status, created_at, karyawan(nama)')
    .order('created_at', { ascending: false })
  if (error) throw new Error('Gagal ambil pengajuan: ' + error.message)
  return data
}

// Semua karyawan + absen mereka HARI INI.
// Filter "absensi.tanggal" cuma nyaring absensi-nya; karyawan yang belum absen tetap muncul
// (absensi-nya array kosong).
export async function ambilKehadiranHariIni() {
  const { supabase } = await siapkan()
  const { data, error } = await supabase
    .from('karyawan')
    .select('id, nama, role, shift(nama, jam_masuk, jam_pulang), absensi(jam_masuk, jam_pulang, status, menit_telat)')
    .eq('absensi.tanggal', tanggalHariIni())
    .order('nama')
  if (error) throw new Error('Gagal ambil kehadiran: ' + error.message)
  return data
}
