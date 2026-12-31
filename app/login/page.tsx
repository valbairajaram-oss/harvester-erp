"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Tractor, Lock, KeyRound, ArrowLeft } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"pin" | "password" | "set-pin">("pin");
  const [phone, setPhone] = useState("");
  const [pin, setPin] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handlePinLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/pin/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "લોગિન નિષ્ફળ.");
      } else {
        router.push("/app");
      }
    } catch {
      setError("નેટવર્ક ભૂલ.");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "લોગિન નિષ્ફળ.");
      } else if (!data.user.hasPin || data.user.forcePinReset) {
        setMode("set-pin");
      } else {
        router.push("/app");
      }
    } catch {
      setError("નેટવર્ક ભૂલ.");
    } finally {
      setLoading(false);
    }
  };

  const handleSetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!/^\d{4}$/.test(newPin)) {
      setError("૪ આંકડાનો PIN નાખો.");
      return;
    }
    if (newPin !== confirmPin) {
      setError("બંને PIN સરખા નથી.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/pin/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: newPin }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || "PIN સેટ ન થઈ શક્યો.");
      else router.push("/app");
    } catch {
      setError("નેટવર્ક ભૂલ.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-900 via-emerald-800 to-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-7">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline mb-4">
          <ArrowLeft className="w-4 h-4" /> વેબસાઇટ પર પાછા જાઓ
        </Link>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-emerald-700 text-white flex items-center justify-center shadow">
            <Tractor className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Harvester ERP લોગિન</h1>
            <p className="text-xs text-slate-500">એડમિન, સુપર એડમિન અને સ્ટાફ પોર્ટલ</p>
          </div>
        </div>

        {mode !== "set-pin" && (
          <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl mb-5">
            <button
              type="button"
              onClick={() => { setMode("pin"); setError(""); }}
              className={`py-2 rounded-lg text-sm font-bold transition ${
                mode === "pin" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600"
              }`}
            >
              4-Digit PIN લોગિન
            </button>
            <button
              type="button"
              onClick={() => { setMode("password"); setError(""); }}
              className={`py-2 rounded-lg text-sm font-bold transition ${
                mode === "password" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600"
              }`}
            >
              પાસવર્ડ લોગિન
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
            {error}
          </div>
        )}

        {mode === "pin" && (
          <form onSubmit={handlePinLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">મોબાઇલ નંબર</label>
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="દા.ત. 9876543210"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">4-Digit PIN</label>
              <input
                required
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                placeholder="••••"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-center text-2xl tracking-[0.6em] font-bold focus:ring-2 focus:ring-emerald-600 outline-none"
              />
            </div>
            <button
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center justify-center gap-2 shadow"
            >
              <Lock className="w-4 h-4" />
              {loading ? "ચેક થાય છે..." : "PIN થી લોગિન કરો"}
            </button>
          </form>
        )}

        {mode === "password" && (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">મોબાઇલ નંબર અથવા ઈમેલ</label>
              <input
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="9876543210 અથવા email"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-600 outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">પાસવર્ડ</label>
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-600 outline-none"
              />
            </div>
            <button
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold flex items-center justify-center gap-2 shadow"
            >
              <KeyRound className="w-4 h-4" />
              {loading ? "લોગિન થાય છે..." : "પાસવર્ડ થી લોગિન કરો"}
            </button>
          </form>
        )}

        {mode === "set-pin" && (
          <form onSubmit={handleSetPin} className="space-y-4">
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
              સફળ લોગિન! હવે રોજિંદા ઝડપી ઉપયોગ માટે તમારો <strong>4-Digit Quick PIN</strong> સેટ કરો.
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">નવો 4-Digit PIN</label>
              <input
                required
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
                placeholder="••••"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-center text-2xl tracking-[0.6em] font-bold"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">PIN કન્ફર્મ કરો</label>
              <input
                required
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))}
                placeholder="••••"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-center text-2xl tracking-[0.6em] font-bold"
              />
            </div>
            <button
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
            >
              {loading ? "સેવ થાય છે..." : "PIN સેટ કરો અને એપ ખોલો"}
            </button>
          </form>
        )}

        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
          <Link href="/forgot-password" className="text-emerald-700 font-bold hover:underline">
            પાસવર્ડ કે PIN ભૂલી ગયા? (Email OTP)
          </Link>
        </div>

        <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600">
          <strong>ડેમો લોગિન (PIN: 1234 / Pass: 123456):</strong><br />
          Admin: <code>9876543210</code> | Senior Staff (View All): <code>9876500001</code> | Staff: <code>9876500002</code> | Super Admin: <code>9999999999</code>
        </div>
      </div>
    </div>
  );
}
