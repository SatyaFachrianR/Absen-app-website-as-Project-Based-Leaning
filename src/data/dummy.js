// DATA DUMMY (data palsu buat latihan).
// Nanti di cabang 3 data ini diganti sama data asli dari API/database.

export const user = {
  nama: "Kirun bocil",
  jabatan: "Raja Dangdut",
  outlet: "Outlet Kemang",
  idKaryawan: "HDR-0142",
  email: "rina@hadir.app",
  noHp: "0812-3456-7890",
  bergabung: "Maret 2025",
};

export const shiftHariIni = {
  nama: "Shift Pagi",
  jamMasuk: "07:00",
  jamPulang: "15:00",
};

export const outlet = {
  nama: "Outlet Kemang",
  alamat: "Jl. Kemang Raya No. 12, Jakarta Selatan",
  radiusMeter: 100, // karyawan cuma boleh absen dalam jarak 100 meter
};

export const ringkasanBulanIni = {
  hadir: 18,
  telat: 2,
  izin: 1,
  alpha: 0,
};

// Riwayat absen: array (daftar) berisi object (satu data absen)
export const riwayat = [
  {
    id: 1,
    tanggal: "Sen, 7 Des 2026",
    masuk: "06:54",
    pulang: null,
    status: "hadir",
  },
  {
    id: 2,
    tanggal: "Sab, 5 Des 2026",
    masuk: "07:12",
    pulang: "15:03",
    status: "telat",
  },
  {
    id: 3,
    tanggal: "Jum, 4 Des 2026",
    masuk: "06:58",
    pulang: "15:01",
    status: "hadir",
  },
  {
    id: 4,
    tanggal: "Kam, 3 Des 2026",
    masuk: null,
    pulang: null,
    status: "izin",
  },
  {
    id: 5,
    tanggal: "Rab, 2 Des 2026",
    masuk: "06:49",
    pulang: "15:10",
    status: "hadir",
  },
  {
    id: 6,
    tanggal: "Sel, 1 Des 2026",
    masuk: "07:08",
    pulang: "15:00",
    status: "telat",
  },
  {
    id: 7,
    tanggal: "Sen, 30 Nov 2026",
    masuk: "06:55",
    pulang: "15:02",
    status: "hadir",
  },
];

export const menuCepat = [
  { label: "Izin", icon: "FileText" },
  { label: "Cuti", icon: "Palmtree" },
  { label: "Lembur", icon: "Timer" },
  { label: "Slip Gaji", icon: "Wallet" },
];
