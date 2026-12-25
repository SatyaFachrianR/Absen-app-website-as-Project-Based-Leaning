import { afterEach, beforeEach, describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { ADMIN, BUDI, RINA, siapinDbIsi } from './bantu.mjs'

let db
beforeEach(async () => { db = await siapinDbIsi() })
afterEach(() => db.tutup())

const satu = (r) => r[0]
// waktu = jam HP pas tombol ditekan, jamHp = jam HP pas dikirim
const offline = (jenis, waktu, jamHp, id = RINA) =>
  db.sebagai(id, `select *, (jam_masuk at time zone 'Asia/Jakarta')::text m, (jam_pulang at time zone 'Asia/Jakarta')::text p
    from kirim_absen_offline($1, $2, $3)`, [jenis, waktu + '+07', jamHp + '+07']).then(satu)
const putus = (absen, status, id = ADMIN) => db.sebagai(id, `select *, (jam_masuk at time zone 'Asia/Jakarta')::text m from putuskan_offline($1, $2)`, [absen, status]).then(satu)

describe('absen offline', () => {
  test('masuk jam 7 dikirim jam 9: tetap jam 7, nunggu dicek admin', async () => {
    await db.jam('2026-12-01 09:00')
    const a = await offline('masuk', '2026-12-01 07:00', '2026-12-01 09:00')
    assert.deepEqual([a.m, a.status, a.offline_status, a.masuk_selisih_hp_menit], ['2026-12-01 07:00:00', 'hadir', 'pending', 0])
  })
  test('jam HP dimundurin 2 jam ketahuan & dikoreksi', async () => {
    await db.jam('2026-12-01 09:10') // jam server. HP-nya bilang 07:10
    const a = await offline('masuk', '2026-12-01 07:00', '2026-12-01 07:10')
    assert.deepEqual([a.m, a.menit_telat, a.masuk_selisih_hp_menit], ['2026-12-01 09:00:00', 120, -120])
  })
  test('dikirim dua kali: nggak dobel, nggak error', async () => {
    await db.jam('2026-12-01 16:00')
    const a = await offline('masuk', '2026-12-01 07:00', '2026-12-01 16:00')
    assert.equal((await offline('masuk', '2026-12-01 07:00', '2026-12-01 16:00')).id, a.id)
    const p = await offline('pulang', '2026-12-01 15:30', '2026-12-01 16:00')
    assert.deepEqual([p.p, p.menit_lembur], ['2026-12-01 15:30:00', 30])
    assert.equal((await offline('pulang', '2026-12-01 15:30', '2026-12-01 16:00')).p, p.p)
  })
  test('pulang offline nimpa yang keburu ditutup otomatis', async () => {
    await db.jam('2026-12-01 07:00')
    await db.sebagai(RINA, `select absen_masuk()`)
    await db.jam('2026-12-01 22:00')
    await db.sql(`select private.tutup_absen_terlewat()`)
    const p = await offline('pulang', '2026-12-01 16:00', '2026-12-01 22:00')
    assert.deepEqual([p.menit_lembur, p.tutup_otomatis], [60, false])
  })
  test('offline kemarin tetap bisa masuk biarpun hari ini udah absen', async () => {
    await db.jam('2026-12-02 07:00')
    await db.sebagai(RINA, `select absen_masuk()`)
    assert.equal((await offline('masuk', '2026-12-01 07:00', '2026-12-02 07:00')).m, '2026-12-01 07:00:00')
  })
  test('ditolak: kelamaan, waktu lebih maju dari jam HP, jenis ngaco', async () => {
    await db.jam('2026-12-04 07:00')
    await assert.rejects(offline('masuk', '2026-12-01 07:00', '2026-12-04 07:00'), /maksimal 2 hari/)
    await assert.rejects(offline('masuk', '2026-12-04 08:00', '2026-12-04 07:00'), /nggak valid/)
    await assert.rejects(offline('cuti', '2026-12-04 07:00', '2026-12-04 07:00'), /nggak valid/)
  })
  test('admin nolak: jam masuk jadi jam nyampe server. Cuma admin, cuma sekali', async () => {
    await db.jam('2026-12-01 09:00')
    const a = await offline('masuk', '2026-12-01 07:00', '2026-12-01 09:00')
    await assert.rejects(putus(a.id, 'ok', RINA), /Cuma admin/)
    const h = await putus(a.id, 'tolak')
    assert.deepEqual([h.m, h.status, h.menit_telat, h.offline_status], ['2026-12-01 09:00:00', 'telat', 120, 'tolak'])
    await assert.rejects(putus(a.id, 'ok'), /udah diputus/)
  })
  test('dikoreksi admin: tanda offline dicabut', async () => {
    await db.jam('2026-12-01 09:00')
    await offline('masuk', '2026-12-01 07:00', '2026-12-01 09:00')
    const k = satu(await db.sebagai(ADMIN, `select * from koreksi_absen($1, '2026-12-01', '08:00', null, 'cek CCTV')`, [RINA]))
    assert.deepEqual([k.offline_status, k.menit_telat], [null, 60])
  })
})

describe('surat dokter', () => {
  const upload = (id, nama) => db.sebagai(id, `insert into storage.objects values ('surat-dokter', $1)`, [nama])
  const ajukan = (id, jenis, surat) => db.sebagai(id, `insert into pengajuan (karyawan_id, jenis, tgl_mulai, tgl_selesai, surat_path) values ($1, $2, '2026-12-01', '2026-12-01', $3)`, [id, jenis, surat])
  const lihat = (id) => db.sebagai(id, `select name from storage.objects`).then((r) => r.length)
  test('upload cuma ke folder sendiri, yang bisa baca cuma pemilik & admin', async () => {
    await upload(RINA, `${RINA}/a.jpg`)
    await assert.rejects(upload(BUDI, `${RINA}/b.jpg`), /row-level security/)
    assert.deepEqual([await lihat(RINA), await lihat(BUDI), await lihat(ADMIN)], [1, 0, 1])
  })
  test('nggak bisa nempelin surat orang lain, surat cuma buat sakit', async () => {
    await assert.rejects(ajukan(BUDI, 'sakit', `${RINA}/a.jpg`), /row-level security/)
    await assert.rejects(ajukan(RINA, 'izin', `${RINA}/a.jpg`), /row-level security/)
    await ajukan(RINA, 'sakit', `${RINA}/a.jpg`)
    await ajukan(RINA, 'sakit', null)
  })
  test('surat yang udah nempel nggak bisa dihapus', async () => {
    await upload(RINA, `${RINA}/a.jpg`); await upload(RINA, `${RINA}/b.jpg`)
    await ajukan(RINA, 'sakit', `${RINA}/a.jpg`)
    await db.sebagai(RINA, `delete from storage.objects`)
    assert.equal(await lihat(RINA), 1)
  })
})

describe('notifikasi', () => {
  const FCM = 'https://fcm.googleapis.com/fcm/send/'
  const nyalain = (id, endpoint = FCM + id) => db.sebagai(id, `select simpan_langganan($1, 'kunci', 'auth')`, [endpoint])
  const isi = () => db.sql(`select karyawan_id, judul from notifikasi order by id`)
  const pengingat = () => db.sql(`select private.buat_pengingat()`)

  test('pengingat masuk: sekali aja, berhenti kalau udah absen / izin / libur', async () => {
    await nyalain(RINA)
    await db.jam('2026-12-01 06:44'); await pengingat()
    assert.equal((await isi()).length, 0)
    await db.jam('2026-12-01 06:45'); await pengingat(); await pengingat()
    assert.deepEqual(await isi(), [{ karyawan_id: RINA, judul: 'Jangan lupa absen masuk' }]) // Budi nggak nyalain
    await db.sql(`insert into libur values ('2026-12-02', 'Libur')`)
    await db.jam('2026-12-02 06:50'); await pengingat()
    await db.sql(`insert into pengajuan (karyawan_id, jenis, tgl_mulai, tgl_selesai, status) values ($1, 'izin', '2026-12-03', '2026-12-03', 'ok')`, [RINA])
    await db.jam('2026-12-03 06:50'); await pengingat()
    await db.jam('2026-12-04 06:40'); await db.sebagai(RINA, `select absen_masuk()`)
    await db.jam('2026-12-04 06:50'); await pengingat()
    assert.equal((await isi()).length, 1)
    await db.jam('2026-12-04 15:05'); await pengingat()
    assert.equal((await isi()).at(-1).judul, 'Jangan lupa absen pulang')
  })
  test('pengajuan & lembur ngabarin orang yang tepat', async () => {
    await nyalain(RINA); await nyalain(ADMIN)
    const [p] = await db.sebagai(RINA, `insert into pengajuan (karyawan_id, jenis, tgl_mulai, tgl_selesai) values ($1, 'izin', '2026-12-05', '2026-12-05') returning id`, [RINA])
    await db.sebagai(ADMIN, `update pengajuan set status = 'ok' where id = $1`, [p.id])
    await db.jam('2026-12-01 07:00'); await db.sebagai(RINA, `select absen_masuk()`)
    await db.jam('2026-12-01 16:00'); await db.sebagai(RINA, `select absen_pulang()`)
    await db.sebagai(ADMIN, `update absensi set lembur_status = 'tolak'`)
    assert.deepEqual((await isi()).map((n) => [n.karyawan_id === ADMIN ? 'admin' : 'rina', n.judul]), [
      ['admin', 'Pengajuan baru'], ['rina', 'Pengajuan disetujui'], ['admin', 'Lembur nunggu keputusan'], ['rina', 'Lembur ditolak'],
    ])
  })
  test('diambil sekali, yang basi dilewatin, user biasa nggak boleh ngambil', async () => {
    await nyalain(RINA)
    await db.jam('2026-12-01 06:50'); await pengingat()
    await assert.rejects(db.sebagai(ADMIN, `select * from ambil_notifikasi()`), /permission denied/)
    await assert.rejects(db.sebagai(ADMIN, `select * from notifikasi`), /permission denied/)
    assert.equal((await db.sql(`select * from ambil_notifikasi()`)).length, 1)
    assert.equal((await db.sql(`select * from ambil_notifikasi()`)).length, 0)
    await db.sql(`insert into notifikasi (karyawan_id, judul, isi) values ($1, 'basi', 'x')`, [RINA])
    await db.jam('2026-12-01 08:00')
    assert.equal((await db.sql(`select * from ambil_notifikasi()`)).length, 0)
  })
  test('alamat push palsu ditolak, HP gantian pindah pemilik', async () => {
    for (const jahat of ['http://fcm.googleapis.com/x', 'https://localhost/x', 'https://fcm.googleapis.com@jahat.id/x', 'https://fcm.googleapis.com.jahat.id/x', 'https://jahatfcm.googleapis.com/x'])
      await assert.rejects(nyalain(RINA, jahat), /check constraint/, jahat)
    await nyalain(RINA, FCM + 'hp'); await nyalain(BUDI, FCM + 'hp')
    assert.deepEqual(await db.sql(`select karyawan_id from push_langganan`), [{ karyawan_id: BUDI }])
    assert.equal((await db.sebagai(RINA, `select * from push_langganan`)).length, 0)
  })
})
