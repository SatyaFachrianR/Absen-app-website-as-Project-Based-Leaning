'use server'

import { ambilProfil } from '../../../../lib/data.js'
import { createAdminClient } from '../../../../lib/supabase/admin.js'
import { rapihinTelepon } from '../../../../lib/telepon.js'

// Server Action khusus admin: hal-hal yang butuh SECRET KEY (bikin akun & ganti password).
//
// PENTING: Server Action itu sebenernya alamat API. Siapa pun yang login bisa manggil
// tanpa lewat halaman /admin. Makanya role SELALU dicek ulang di sini.
async function siapkanAdmin() {
  const profil = await ambilProfil() // dari sesi login, bukan dari data kiriman browser
  if (profil.role !== 'admin') return { error: 'Cuma admin yang boleh.' }
  const admin = createAdminClient()
  if (!admin) return { error: 'SUPABASE_SECRET_KEY belum dipasang di server. Lihat README bagian "Kunci rahasia".' }
  return { admin }
}

export async function tambahKaryawan(isian) {
  const { admin, error } = await siapkanAdmin()
  if (error) return { error }

  const nama = String(isian.nama ?? '').trim()
  const email = String(isian.email ?? '').trim().toLowerCase()
  const password = String(isian.password ?? '')
  const telepon = rapihinTelepon(isian.telepon)
  if (nama.length < 2) return { error: 'Nama wajib diisi.' }
  if (!email.includes('@')) return { error: 'Email nggak valid.' }
  if (!telepon) return { error: 'Nomor HP nggak valid. Contoh: 0812 3456 7890.' }
  if (password.length < 8) return { error: 'Password awal minimal 8 huruf.' }

  // Cek nomor dulu, biar nggak keburu bikin akun yang akhirnya gagal
  const { data: kembar } = await admin.from('karyawan').select('id').eq('telepon', telepon).maybeSingle()
  if (kembar) return { error: 'Nomor HP itu udah dipakai karyawan lain.' }

  // 1. Bikin akun login. Trigger di database otomatis bikin baris karyawan-nya.
  const { data, error: gagalAkun } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true, // admin yang jamin emailnya bener, nggak usah klik link konfirmasi
    user_metadata: { nama },
  })
  if (gagalAkun) return { error: gagalAkun.code === 'email_exists' ? 'Email itu udah terdaftar.' : gagalAkun.message }

  // 2. Lengkapin barisnya
  const { error: gagalData } = await admin
    .from('karyawan')
    .update({
      telepon,
      shift_id: Number(isian.shift_id),
      role: isian.role === 'admin' ? 'admin' : 'karyawan',
    })
    .eq('id', data.user.id)

  // Langkah 2 gagal -> akun dari langkah 1 dihapus lagi. Jangan ninggalin data setengah jadi.
  if (gagalData) {
    await admin.auth.admin.deleteUser(data.user.id)
    return { error: 'Gagal nyimpen data: ' + gagalData.message }
  }
  return { error: null }
}

export async function gantiPassword(karyawanId, password) {
  const { admin, error } = await siapkanAdmin()
  if (error) return { error }
  if (String(password ?? '').length < 8) return { error: 'Password minimal 8 huruf.' }
  const { error: gagal } = await admin.auth.admin.updateUserById(karyawanId, { password })
  return { error: gagal?.message ?? null }
}
