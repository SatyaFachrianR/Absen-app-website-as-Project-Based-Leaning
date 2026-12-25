import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from './supabase/server.js'
import { rentangBulan, tanggalHariIni } from './waktu.js'
import { geserTanggal, seninMinggu } from './rekap.js'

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

// Tunggu query, kalau error -> throw (ditangkep error.jsx). Biar nggak ngulang if yang sama terus.
async function ambil(apa, query) {
  const { data, error } = await query
  if (error) throw new Error(`Gagal ambil ${apa}: ${error.message}`)
  return data
}

// ID user login aja (dipakai form pengajuan buat ngisi karyawan_id)
export async function ambilUserId() {
  const { userId } = await siapkan()
  return userId
}

// Data diri + kantor + shift dasar dalam 1 query.
// "shift!karyawan_shift_id_fkey" = ambil shift lewat foreign key ITU. Harus disebut,
// karena sekarang ada jalan lain dari karyawan ke shift (lewat jadwal_shift & absensi).
export const ambilProfil = cache(async () => {
  const { supabase, userId } = await siapkan()
  return ambil('profil', supabase
    .from('karyawan')
    .select('id, nama, email, telepon, role, created_at, kantor(nama, latitude, longitude, radius_meter), shift!karyawan_shift_id_fkey(nama, jam_masuk, jam_pulang)')
    .eq('id', userId)
    .single()) // pasti 1 baris -> hasilnya object, bukan array
})

// Kondisi absen saat ini: { tanggal, shift, absen, hari_kerja, libur }
export async function ambilStatusAbsen() {
  const { supabase } = await siapkan()
  return ambil('status absen', supabase.rpc('status_absen'))
}

// Kalender 1 bulan (hadir/telat/izin/libur/alpha), terbaru di atas. Berhenti di hari ini.
// karyawanId dikosongin = diri sendiri. Punya orang lain cuma kekirim kalau admin (dijaga RLS).
export async function ambilKalender(bulan, karyawanId) {
  const { supabase, userId } = await siapkan()
  const { awal, akhir } = rentangBulan(bulan)
  const hariIni = tanggalHariIni()
  return ambil('kalender', supabase.rpc('kalender', {
    p_karyawan: karyawanId ?? userId,
    p_dari: awal,
    p_sampai: akhir < hariIni ? akhir : hariIni,
  }))
}

// Pengajuan izin/sakit/cuti punya sendiri, terbaru di atas.
export async function ambilPengajuan() {
  const { supabase, userId } = await siapkan()
  return ambil('pengajuan', supabase
    .from('pengajuan')
    .select('id, jenis, tgl_mulai, tgl_selesai, alasan, status, created_at, surat_path')
    .eq('karyawan_id', userId)
    .order('created_at', { ascending: false }))
}

export async function ambilSisaCuti() {
  const { supabase, userId } = await siapkan()
  const tahun = Number(tanggalHariIni().slice(0, 4))
  return ambil('sisa cuti', supabase.rpc('sisa_cuti', { p_karyawan: userId, p_tahun: tahun }))
}

export async function ambilPengaturan() {
  const { supabase } = await siapkan()
  return ambil('pengaturan', supabase.from('pengaturan').select('*').single())
}

// Gaji sendiri 1 bulan. "slip" = hasil resmi yang udah ditutup admin (null kalau belum).
export async function ambilGajiSendiri(bulan) {
  const { supabase, userId } = await siapkan()
  const [hitungan, slip] = await Promise.all([
    ambil('hitungan gaji', supabase.rpc('rekap_gaji', { p_periode: bulan, p_karyawan: userId })),
    ambil('slip gaji', supabase.from('payroll').select('*').eq('karyawan_id', userId).eq('periode', bulan).maybeSingle()),
  ])
  return { hitungan: hitungan[0], slip }
}

// ===== Khusus admin (RLS ngebuka semua baris kalau role = admin) =====

// Bukan admin -> dilempar ke /home. Dipanggil di tiap halaman /admin.
// Pengaman yang beneran tetap RLS di database, ini cuma biar tampilannya rapi.
export async function wajibAdmin() {
  const profil = await ambilProfil()
  if (profil.role !== 'admin') redirect('/home')
  return profil
}

// Jumlah yang nunggu keputusan (pengajuan + lembur + absen offline), buat angka di menu Admin.
// head: true = minta JUMLAHNYA aja, isinya nggak ikut dikirim.
export async function ambilJumlahMenunggu() {
  const { supabase } = await siapkan()
  const [pengajuan, lembur, offline] = await Promise.all([
    supabase.from('pengajuan').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('absensi').select('id', { count: 'exact', head: true }).eq('lembur_status', 'pending'),
    supabase.from('absensi').select('id', { count: 'exact', head: true }).eq('offline_status', 'pending'),
  ])
  return (pengajuan.count ?? 0) + (lembur.count ?? 0) + (offline.count ?? 0)
}

// Semua pengajuan + nama karyawannya
export async function ambilSemuaPengajuan() {
  const { supabase } = await siapkan()
  return ambil('pengajuan', supabase
    .from('pengajuan')
    .select('id, jenis, tgl_mulai, tgl_selesai, alasan, status, created_at, surat_path, karyawan(nama)')
    .order('created_at', { ascending: false }))
}

// Lembur yang belum diputus
export async function ambilLemburMenunggu() {
  const { supabase } = await siapkan()
  return ambil('lembur', supabase
    .from('absensi')
    .select('id, tanggal, jam_pulang, menit_lembur, karyawan(nama)')
    .eq('lembur_status', 'pending')
    .order('tanggal', { ascending: false }))
}

// Absen masuk offline yang belum dicek admin
export async function ambilOfflineMenunggu() {
  const { supabase } = await siapkan()
  return ambil('absen offline', supabase
    .from('absensi')
    .select('id, tanggal, jam_masuk, masuk_diterima_pada, masuk_selisih_hp_menit, karyawan(nama)')
    .eq('offline_status', 'pending')
    .order('tanggal', { ascending: false }))
}

// Semua karyawan + shift & absen mereka HARI INI.
// Filter "absensi.tanggal" cuma nyaring absensi-nya; karyawan yang belum absen tetap muncul
// (absensi-nya array kosong). Sama buat jadwal_shift minggu ini.
export async function ambilKehadiranHariIni() {
  const { supabase } = await siapkan()
  const hariIni = tanggalHariIni()
  const data = await ambil('kehadiran', supabase
    .from('karyawan')
    .select(`id, nama, role,
      shift!karyawan_shift_id_fkey(nama, jam_masuk, jam_pulang),
      jadwal_shift(shift(nama, jam_masuk, jam_pulang)),
      absensi(jam_masuk, jam_pulang, status, menit_telat, di_luar_radius, jarak_masuk_meter)`)
    .eq('absensi.tanggal', hariIni)
    .eq('jadwal_shift.minggu_mulai', seninMinggu(hariIni))
    .order('nama'))
  // Dirapihin: jadwal minggu ini menang, kalau kosong pakai shift dasar
  return data.map((k) => ({
    id: k.id,
    nama: k.nama,
    shift: k.jadwal_shift[0]?.shift ?? k.shift,
    absen: k.absensi[0] ?? null,
  }))
}

export async function ambilSemuaShift() {
  const { supabase } = await siapkan()
  return ambil('shift', supabase.from('shift').select('*').order('id'))
}

export async function ambilSemuaKaryawan() {
  const { supabase } = await siapkan()
  return ambil('karyawan', supabase
    .from('karyawan')
    .select('id, nama, email, telepon, role, shift_id, upah_harian')
    .order('nama'))
}

// 1 karyawan. Nggak ketemu -> null (halamannya nampilin 404)
export async function ambilKaryawan(id) {
  const { supabase } = await siapkan()
  return ambil('karyawan', supabase
    .from('karyawan')
    .select('id, nama, email, telepon, role, shift_id, upah_harian')
    .eq('id', id)
    .maybeSingle())
}

// Jadwal minggu itu + minggu sebelumnya (buat tahu giliran rotasinya)
export async function ambilJadwal(minggu) {
  const { supabase } = await siapkan()
  return ambil('jadwal', supabase
    .from('jadwal_shift')
    .select('karyawan_id, minggu_mulai, shift_id')
    .in('minggu_mulai', [geserTanggal(minggu, -7), minggu]))
}

export async function ambilLibur(tahun) {
  const { supabase } = await siapkan()
  return ambil('libur', supabase
    .from('libur')
    .select('tanggal, nama')
    .gte('tanggal', `${tahun}-01-01`)
    .lte('tanggal', `${tahun}-12-31`)
    .order('tanggal'))
}

export async function ambilKantor() {
  const { supabase } = await siapkan()
  return ambil('kantor', supabase.from('kantor').select('*').order('id'))
}

// Hitungan gaji semua karyawan + slip yang udah ditutup
export async function ambilGajiSemua(bulan) {
  const { supabase } = await siapkan()
  const [hitungan, slip] = await Promise.all([
    ambil('hitungan gaji', supabase.rpc('rekap_gaji', { p_periode: bulan })),
    ambil('payroll', supabase.from('payroll').select('karyawan_id, total, created_at').eq('periode', bulan)),
  ])
  return { hitungan, slip }
}
