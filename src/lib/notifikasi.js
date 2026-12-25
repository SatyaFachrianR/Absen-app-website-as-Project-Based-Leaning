import { createClient } from './supabase/client.js'

// Web Push: tiap browser dapet 1 "alamat" (endpoint) dari Google/Apple/Mozilla/Microsoft.
// Alamat itu disimpen di database, server kita ngirim notifikasi ke situ,
// terus service worker (public/sw.js) yang nampilin di HP, biarpun app-nya ditutup.

const KUNCI_PUBLIK = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY

const ambilDaftaran = async () => ('serviceWorker' in navigator ? navigator.serviceWorker.getRegistration() : undefined)

// -> 'nyala' | 'mati' | 'ditolak' | 'nggak-bisa'
export async function cekNotifikasi() {
  if (!KUNCI_PUBLIK || !('PushManager' in window) || !('Notification' in window)) return 'nggak-bisa'
  const daftaran = await ambilDaftaran()
  if (!daftaran) return 'nggak-bisa' // npm run dev: service worker emang nggak dipasang
  if (Notification.permission === 'denied') return 'ditolak'
  const langganan = await daftaran.pushManager.getSubscription()
  if (!langganan) return 'mati'
  // HP dipakai gantian: langganannya ada, tapi punya akun lain -> buat akun ini masih mati
  const { data } = await createClient().from('push_langganan').select('endpoint').eq('endpoint', langganan.endpoint)
  return data?.length ? 'nyala' : 'mati'
}

export async function nyalainNotifikasi() {
  if ((await Notification.requestPermission()) !== 'granted') return 'ditolak'
  const { pushManager } = await navigator.serviceWorker.ready
  await (await pushManager.getSubscription())?.unsubscribe() // buang yang lama, siapa tau kuncinya udah ganti
  const langganan = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: KUNCI_PUBLIK })
  const { endpoint, keys } = langganan.toJSON()
  const { error } = await createClient().rpc('simpan_langganan', { p_endpoint: endpoint, p_p256dh: keys.p256dh, p_auth: keys.auth })
  if (error) {
    await langganan.unsubscribe()
    throw new Error(error.message)
  }
  return 'nyala'
}

// Dipanggil juga pas logout, biar notifikasi orang ini nggak nongol di HP yang dipakai orang lain
export async function matiinNotifikasi() {
  const langganan = await (await ambilDaftaran())?.pushManager?.getSubscription()
  if (langganan) {
    await createClient().from('push_langganan').delete().eq('endpoint', langganan.endpoint)
    await langganan.unsubscribe()
  }
  return 'mati'
}
