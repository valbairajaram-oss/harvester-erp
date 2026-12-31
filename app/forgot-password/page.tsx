"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft, CheckCircle2 } from "lucide-react";
import PasswordInput from "@/components/PasswordInput";

export default function ForgotPasswordPage() {
  const [purpose, setPurpose] = useState<"password" | "pin">("password");
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"email" | "otp" | "done">("email");
  const [otpCode, setOtpCode] = useState("");
  const [newValue, setNewValue] = useState("");
  const [devOtpHint, setDevOtpHint] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const sendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "OTP મોકલવામાં ભૂલ.");
      } else {
        if (data.devOtp) setDevOtpHint(data.devOtp);
        setStep("otp");
      }
    } catch {
      setError("નેટવર્ક ભૂલ.");
    } finally {
      setLoading(false);
    }
  };

  const resetSecret = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otpCode, purpose, newValue }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "રીસેટ નિષ્ફળ.");
      } else {
        setStep("done");
      }
    } catch {
      setError("નેટવર્ક ભૂલ.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl p-7">
        <Link href="/login" className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline mb-4">
          <ArrowLeft className="w-4 h-4" /> લોગિન પર પાછા જાઓ
        </Link>

        <h1 className="text-xl font-extrabold text-slate-900 mb-1">Email દ્વારા રીસેટ કરો</h1>
        <p className="text-xs text-slate-500 mb-5">રજીસ્ટર્ડ Email પર ૬ આંકડાનો OTP આવશે</p>

        {step !== "done" && (
          <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl mb-5">
            <button
              type="button"
              onClick={() => setPurpose("password")}
              className={`py-2 rounded-lg text-sm font-bold ${purpose === "password" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600"}`}
            >
              પાસવર્ડ રીસેટ
            </button>
            <button
              type="button"
              onClick={() => setPurpose("pin")}
              className={`py-2 rounded-lg text-sm font-bold ${purpose === "pin" ? "bg-white text-emerald-700 shadow-sm" : "text-slate-600"}`}
            >
              4-Digit PIN રીસેટ
            </button>
          </div>
        )}

        {error && <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

        {step === "email" && (
          <form onSubmit={sendOtp} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">રજીસ્ટર્ડ Email</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="amit@harvestererp.com"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <button disabled={loading} className="w-full py-3.5 rounded-xl bg-emerald-700 text-white font-bold flex items-center justify-center gap-2">
              <Mail className="w-4 h-4" /> {loading ? "મોકલાય છે..." : "OTP મોકલો"}
            </button>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={resetSecret} className="space-y-4">
            {devOtpHint && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                <strong>Dev Mode OTP:</strong> <code>{devOtpHint}</code> (પ્રોડક્શનમાં SMTP થી Email માં જશે)
              </div>
            )}
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Email પર આવેલ 6-Digit OTP</label>
              <input
                required
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="123456"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-center tracking-widest font-bold"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">
                {purpose === "pin" ? "નવો 4-Digit PIN" : "નવો પાસવર્ડ"}
              </label>
              <PasswordInput
                required
                maxLength={purpose === "pin" ? 4 : 50}
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder={purpose === "pin" ? "••••" : "ઓછામાં ઓછા ૪ અક્ષર"}
                inputClassName="w-full px-4 py-3 rounded-xl border border-slate-300"
              />
            </div>
            <button disabled={loading} className="w-full py-3.5 rounded-xl bg-emerald-700 text-white font-bold">
              {loading ? "સેવ થાય છે..." : "રીસેટ કન્ફર્મ કરો"}
            </button>
          </form>
        )}

        {step === "done" && (
          <div className="text-center py-6 space-y-4">
            <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
            <h2 className="text-lg font-bold text-slate-900">
              {purpose === "pin" ? "નવો 4-Digit PIN સેટ થઈ ગયો!" : "નવો પાસવર્ડ સેટ થઈ ગયો!"}
            </h2>
            <Link href="/login" className="inline-block px-6 py-3 rounded-xl bg-emerald-700 text-white font-bold">
              હવે લોગિન કરો
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
