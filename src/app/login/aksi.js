'use server'

import { createClient } from '../../lib/supabase/server.js'
import { createAdminClient } from '../../lib/supabase/admin.js'
import { rapihinTelepon } from '../../lib/telepon.js'

// 'use server' = Server Action: function yang DIPANGGIL dari browser tapi JALAN di server.
//
// Login pakai nomor HP. Supabase login-nya pakai email, jadi emailnya dicari dulu di sini.
// Kenapa di server? Kalau browser yang nyari, orang bisa masukin nomor siapa aja
// dan dapet emailnya. Di sini emailnya nggak pernah keluar dari server.
export async function masukPakaiTelepon(teksTelepon, password) {
  const salah = { error: 'Nomor HP/email atau password salah.' }

  const telepon = rapihinTelepon(teksTelepon)
  if (!telepon || typeof password !== 'string') return salah

  const admin = createAdminClient()
  if (!admin) return { error: 'Login pakai nomor HP belum aktif. Pakai email dulu.' }

  const { data } = await admin.from('karyawan').select('email').eq('telepon', telepon).maybeSingle()

  // Nomornya nggak ada -> tetap coba login pakai email palsu, biar lama jawabannya mirip.
  // Kalau langsung ditolak, orang bisa nebak nomor mana yang terdaftar dari cepetnya jawaban.
  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({
    email: data?.email ?? 'nggak-ada@hadir.invalid',
    password,
  })
  return error ? salah : { error: null } // sukses: cookie sesi udah kepasang dari server
}
