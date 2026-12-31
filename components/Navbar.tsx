"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, Tractor, PhoneCall, LogIn } from "lucide-react";
import { useState } from "react";

const links = [
  { href: "/", label: "હોમ" },
  { href: "/services", label: "સેવાઓ" },
  { href: "/gallery", label: "ગેલેરી" },
  { href: "/about", label: "અમારા વિશે" },
  { href: "/contact", label: "સંપર્ક" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-emerald-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shadow">
            <Tractor className="w-6 h-6" />
          </div>
          <div>
            <div className="font-bold text-lg leading-tight text-emerald-900">મહાદેવ હાર્વેસ્ટર</div>
            <div className="text-xs text-emerald-600 font-medium">ખેતી કાપણી & ERP</div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-6">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`text-sm font-semibold transition-colors ${
                pathname === l.href ? "text-emerald-700 border-b-2 border-emerald-700 pb-1" : "text-slate-600 hover:text-emerald-700"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/contact"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold shadow-sm transition"
          >
            <PhoneCall className="w-4 h-4" />
            સંપર્ક કરો
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold shadow-sm transition"
          >
            <LogIn className="w-4 h-4" />
            એપ લોગિન
          </Link>
        </div>

        <button
          onClick={() => setOpen(!open)}
          className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
          aria-label="મેનુ"
        >
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden bg-white border-t border-slate-100 px-4 py-3 space-y-2">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className={`block px-3 py-2 rounded-lg text-sm font-semibold ${
                pathname === l.href ? "bg-emerald-50 text-emerald-700" : "text-slate-700"
              }`}
            >
              {l.label}
            </Link>
          ))}
          <div className="pt-2 flex gap-2">
            <Link
              href="/contact"
              onClick={() => setOpen(false)}
              className="flex-1 text-center py-2.5 rounded-xl bg-amber-500 text-white text-sm font-bold"
            >
              સંપર્ક કરો
            </Link>
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="flex-1 text-center py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-bold"
            >
              એપ લોગિન
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
