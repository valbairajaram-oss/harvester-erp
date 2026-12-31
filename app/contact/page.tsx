"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { MessageCircle, Phone, MapPin } from "lucide-react";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [village, setVillage] = useState("");
  const [phone, setPhone] = useState("");
  const [crop, setCrop] = useState("ઘઉં");
  const [message, setMessage] = useState("");

  const handleWhatsAppSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const waNumber = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919876543210";
    const text = `નમસ્તે મહાદેવ હાર્વેસ્ટર,\nનામ: ${name}\nગામ: ${village}\nમોબાઇલ: ${phone}\nપાક: ${crop}\nવિગત: ${message || "કાપણી માટે સંપર્ક કરવો છે."}`;
    window.open(`https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`, "_blank");
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 w-full">
        <div className="text-center mb-10">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-emerald-950">સંપર્ક કરો (WhatsApp)</h1>
          <p className="text-slate-600 mt-2">નીચેની વિગત ભરીને સીધો WhatsApp પર મેસેજ મોકલો</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-2 bg-emerald-900 text-white rounded-3xl p-8 flex flex-col justify-between">
            <div>
              <h2 className="text-2xl font-bold mb-4">મહાદેવ હાર્વેસ્ટર સર્વિસ</h2>
              <p className="text-emerald-200 text-sm mb-6">
                ઘઉં, રાયડો, સોયાબીન, મગ, તલ કે ચોખાની કાપણી માટે ગમે ત્યારે ફોન અથવા WhatsApp કરો.
              </p>
              <div className="space-y-4 text-sm">
                <a href="tel:+919876543210" className="flex items-center gap-3 hover:text-amber-300">
                  <Phone className="w-5 h-5 text-amber-400" /> +91 98765 43210
                </a>
                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-amber-400" /> જામનગર / લાલપુર, ગુજરાત
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleWhatsAppSubmit} className="lg:col-span-3 bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">તમારું નામ *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="દા.ત. રમેશભાઈ પટેલ"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">ગામનું નામ *</label>
                <input
                  required
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  placeholder="દા.ત. લાલપુર"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">મોબાઇલ નંબર *</label>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10 આંકડાનો નંબર"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">પાક</label>
                <select
                  value={crop}
                  onChange={(e) => setCrop(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  <option>ઘઉં</option>
                  <option>રાયડો</option>
                  <option>સોયાબીન</option>
                  <option>મગ</option>
                  <option>તલ</option>
                  <option>અડદ</option>
                  <option>ચોખા</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">સંદેશ / અંદાજિત વીઘા</label>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="તમારી વિગત અહીં લખો..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-base shadow transition"
            >
              <MessageCircle className="w-5 h-5" />
              સીધો WhatsApp પર મેસેજ મોકલો
            </button>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}
