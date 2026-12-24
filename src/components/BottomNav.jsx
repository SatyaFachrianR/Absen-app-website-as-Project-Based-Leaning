"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { History, Home, ScanFace, User } from "lucide-react";

// Daftar menu di navigasi bawah (array berisi object)
const menu = [
  { to: "/home", label: "Beranda", Icon: Home },
  { to: "/absen", label: "Absen", Icon: ScanFace },
  { to: "/riwayat", label: "Riwayat", Icon: History },
  { to: "/profil", label: "Profil", Icon: User },
];

export default function BottomNav() {
  // usePathname = alamat halaman yang lagi dibuka, misal '/home'
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md px-5 pb-5">
      <div className="flex items-center justify-between rounded-full bg-ink p-2 shadow-2xl ring-1 ring-white/10">
        {/* .map() = ulangi buat setiap item di array "menu", hasilnya 4 tombol */}
        {menu.map(({ to, label, Icon }) => {
          // Aktif kalau alamat sekarang sama dengan alamat menu ini
          const isActive = pathname === to;
          return (
            <Link
              key={to}
              href={to}
              className={`flex items-center gap-2 rounded-full px-4 py-3 text-sm font-semibold transition ${
                isActive ? "bg-lime text-ink" : "text-white/50 hover:text-white"
              }`}
            >
              <Icon size={20} />
              {/* Teks label cuma muncul di menu yang aktif */}
              {isActive && <span>{label}</span>}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
