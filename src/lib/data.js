import { cache } from 'react'
import { createClient } from './supabase/server.js'
import { awalBulanIni } from './waktu.js'

// Semua "ambil data dari database" dikumpulin di sini.
// File ini cuma dipakai di SERVER (page.jsx tanpa 'use client').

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
export async function ambilProfil() {
  const { supabase, userId } = await siapkan()
  const { data, error } = await supabase
    .from('karyawan')
    .select('nama, email, role, created_at, kantor(nama), shift(nama, jam_masuk, jam_pulang, toleransi_menit)')
    .eq('id', userId)
    .single() // pasti 1 baris -> hasilnya object, bukan array
  if (error) throw new Error('Gagal ambil profil: ' + error.message)
  return data
}

// Semua absensi bulan ini, terbaru di atas.
export async function ambilAbsensiBulanIni() {
  const { supabase, userId } = await siapkan()
  const { data, error } = await supabase
    .from('absensi')
    .select('id, tanggal, jam_masuk, jam_pulang, status, menit_telat, menit_lembur')
    .eq('karyawan_id', userId)
    .gte('tanggal', awalBulanIni()) // gte = greater than or equal (>=)
    .order('tanggal', { ascending: false })
  if (error) throw new Error('Gagal ambil absensi: ' + error.message)
  return data
}

// Semua pengajuan izin/sakit/cuti, terbaru di atas.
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
