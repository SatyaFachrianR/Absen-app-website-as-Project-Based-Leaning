import { createHash, timingSafeEqual } from 'node:crypto'
import { sendNotification } from 'web-push'
import { createAdminClient } from '../../../lib/supabase/admin.js'

// POST /api/notifikasi: ngirim notifikasi yang ngantre di tabel "notifikasi".
// Yang manggil: database (pg_cron + pg_net), tiap menit kalau ada isinya.
// Alamat ini kebuka buat umum, jadi dijaga pakai CRON_SECRET.

const sidik = (teks) => createHash('sha256').update(teks).digest()

function bolehMasuk(request) {
  const rahasia = process.env.CRON_SECRET
  if (!rahasia) return false
  // timingSafeEqual: lamanya ngebandingin selalu sama, jadi rahasianya nggak bisa
  // ditebak huruf demi huruf dari cepetnya jawaban. Di-hash dulu biar panjangnya sama.
  return timingSafeEqual(sidik(request.headers.get('authorization') ?? ''), sidik(`Bearer ${rahasia}`))
}

export async function POST(request) {
  if (!bolehMasuk(request)) return Response.json({ error: 'Nggak boleh' }, { status: 401 })

  const admin = createAdminClient()
  const publik = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const privat = process.env.VAPID_PRIVATE_KEY
  if (!admin || !publik || !privat) return Response.json({ error: 'Env belum lengkap' }, { status: 503 })

  const { data: daftar, error } = await admin.rpc('ambil_notifikasi')
  if (error) return Response.json({ error: error.message }, { status: 500 })

  // VAPID = tanda pengenal pengirim. Subject harus https, di localhost pakai alamat contoh.
  const { origin } = new URL(request.url)
  const vapidDetails = {
    subject: origin.startsWith('https://') ? origin : 'https://hadir.invalid',
    publicKey: publik,
    privateKey: privat,
  }

  // allSettled = 1 HP gagal, yang lain tetap lanjut
  const hasil = await Promise.allSettled(
    daftar.map((n) =>
      sendNotification(
        { endpoint: n.endpoint, keys: { p256dh: n.p256dh, auth: n.auth } },
        JSON.stringify({ judul: n.judul, isi: n.isi, alamat: n.alamat }),
        { vapidDetails, TTL: 3600, urgency: 'high', timeout: 8000 }, // TTL: HP mati lebih dari 1 jam -> batal
      ),
    ),
  )

  // 404/410 = alamatnya udah mati (app dihapus / izin dicabut) -> buang dari database
  const mati = daftar.filter((_, i) => [404, 410].includes(hasil[i].reason?.statusCode)).map((n) => n.endpoint)
  if (mati.length > 0) await admin.from('push_langganan').delete().in('endpoint', mati)

  const terkirim = hasil.filter((h) => h.status === 'fulfilled').length
  return Response.json({ terkirim, gagal: hasil.length - terkirim, dibuang: mati.length })
}
