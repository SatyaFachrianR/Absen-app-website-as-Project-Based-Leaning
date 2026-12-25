"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { History, Home, ScanFace, ShieldCheck, User } from "lucide-react";

// Daftar menu di navigasi bawah (array berisi object)
const menu = [
  { to: "/home", label: "Beranda", Icon: Home },
  { to: "/absen", label: "Absen", Icon: ScanFace },
  { to: "/riwayat", label: "Riwayat", Icon: History },
  { to: "/profil", label: "Profil", Icon: User },
];

// isAdmin dikirim dari layout (server). true -> menu Admin ikut muncul
export default function BottomNav({ isAdmin = false, jumlahMenunggu = 0 }) {
  // usePathname = alamat halaman yang lagi dibuka, misal '/home'
  const pathname = usePathname();

  // Array baru: menu biasa + menu admin kalau dia admin (... = "tumpahin" isi array)
  const daftarMenu = isAdmin
    ? [...menu, { to: "/admin", label: "Admin", Icon: ShieldCheck, angka: jumlahMenunggu }]
    : menu;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md px-5 pb-5">
      <div className="flex items-center justify-between rounded-full bg-ink p-2 shadow-2xl ring-1 ring-white/10">
        {/* .map() = ulangi buat setiap item di array "menu", hasilnya 4 tombol */}
        {daftarMenu.map(({ to, label, Icon, angka }) => {
          // startsWith: /admin/karyawan tetap nyalain menu Admin
          const isActive = pathname.startsWith(to);
          return (
            <Link
              key={to}
              href={to}
              className={`flex items-center gap-2 rounded-full px-4 py-3 text-sm font-semibold transition ${
                isActive ? "bg-accent text-on-accent" : "text-white/50 hover:text-white"
              }`}
            >
              <span className="relative">
                <Icon size={20} aria-label={label} />
                {angka > 0 && (
                  <span className="absolute -right-2.5 -top-2.5 grid h-4 min-w-4 place-items-center rounded-full bg-white px-1 text-[10px] font-bold text-accent">
                    {angka}
                  </span>
                )}
              </span>
              {/* Teks label cuma muncul di menu yang aktif */}
              {isActive && <span>{label}</span>}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
