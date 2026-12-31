"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ChevronLeft, ChevronRight, PhoneCall, CheckCircle2, Wheat, Tractor, ShieldCheck, ArrowRight } from "lucide-react";

const slides = [
  {
    image: "/images/hero-fleet.jpg",
    title: "આધુનિક હાર્વેસ્ટર ફ્લીટ — સમયસર અને શુદ્ધ કાપણી",
    subtitle: "પ્રીત, વિશાલ અને સોનાલિકા જેવા ૪+ પાવરફુલ હાર્વેસ્ટર અને અનુભવી સ્ટાફ સાથે તમારા ખેતરમાં.",
  },
  {
    image: "/images/gallery-wheat.jpg",
    title: "ઘઉં, રાયડો અને સોયાબીનની ઝડપી કાપણી",
    subtitle: "ઓછા દાણા બગાડ અને વ્યાજબી વીઘા ભાવ સાથે સંપૂર્ણ વિશ્વાસપાત્ર કામગીરી.",
  },
  {
    image: "/images/gallery-farmer.jpg",
    title: "ખેડૂતોનો વિશ્વાસ — અમારી ઓળખ",
    subtitle: "જામનગર, લાલપુર, ધ્રોલ અને સમગ્ર સૌરાષ્ટ્રના ખેડૂતોની પ્રથમ પસંદગી.",
  },
];

const crops = [
  { name: "ઘઉં", desc: "શુદ્ધ દાણા અને ઝડપી કાપણી" },
  { name: "રાયડો", desc: "ઓછા બગાડ સાથે ચોક્કસ થ્રેસિંગ" },
  { name: "સોયાબીન", desc: "ભેજ અને દાણા સાચવીને કાપણી" },
  { name: "મગ અને અડદ", desc: "નાજુક પાક માટે ખાસ સેટિંગ" },
  { name: "તલ", desc: "સફાઈદાર અને ઝડપી કામગીરી" },
  { name: "ચોખા", desc: "ભારે ખેતરમાં પણ સરળ કામ" },
];

export default function HomePage() {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setIdx((p) => (p + 1) % slides.length), 5000);
    return () => clearInterval(t);
  }, []);

  const current = slides[idx];

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      {/* Hero Harvester Slider */}
      <section className="relative h-[520px] sm:h-[580px] overflow-hidden bg-emerald-950">
        <img
          src={current.image}
          alt={current.title}
          className="w-full h-full object-cover opacity-75 transition-all duration-700"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/90 via-emerald-950/60 to-transparent" />

        <div className="absolute inset-0 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col justify-center">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold w-fit mb-4">
            <Tractor className="w-4 h-4" /> મહાદેવ હાર્વેસ્ટર સર્વિસ
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white max-w-2xl leading-tight mb-4">
            {current.title}
          </h1>
          <p className="text-base sm:text-lg text-emerald-100 max-w-xl mb-8">
            {current.subtitle}
          </p>
          <div className="flex flex-wrap gap-4">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold shadow-lg transition"
            >
              <PhoneCall className="w-5 h-5" />
              સંપર્ક કરો (WhatsApp)
            </Link>
            <Link
              href="/gallery"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold backdrop-blur border border-white/30 transition"
            >
              ખેતર ગેલેરી જુઓ
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>

        {/* Slider Controls */}
        <button
          onClick={() => setIdx((idx - 1 + slides.length) % slides.length)}
          className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/40 hover:bg-black/60 text-white"
          aria-label="પાછળ"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button
          onClick={() => setIdx((idx + 1) % slides.length)}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-black/40 hover:bg-black/60 text-white"
          aria-label="આગળ"
        >
          <ChevronRight className="w-6 h-6" />
        </button>

        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-2">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => setIdx(i)}
              className={`h-2.5 rounded-full transition-all ${i === idx ? "w-8 bg-amber-400" : "w-2.5 bg-white/50"}`}
              aria-label={`સ્લાઇડ ${i + 1}`}
            />
          ))}
        </div>
      </section>

      {/* Highlights */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-10 relative z-10 grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          { icon: Tractor, title: "૪+ આધુનિક હાર્વેસ્ટર", desc: "પ્રીત, વિશાલ અને સોનાલિકા મશીન હંમેશા તૈયાર" },
          { icon: ShieldCheck, title: "અનુભવી ડ્રાઈવર અને સ્ટાફ", desc: "પંજાબ અને ગુજરાતના કુશળ ઓપરેટર દ્વારા કાપણી" },
          { icon: CheckCircle2, title: "પારદર્શક હિસાબ અને બિલ", desc: "દરેક ખેડૂતને WhatsApp પર તાત્કાલિક પાકું બિલ" },
        ].map((item, i) => (
          <div key={i} className="bg-white rounded-2xl p-6 shadow-md border border-emerald-100 flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <item.icon className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-lg">{item.title}</h3>
              <p className="text-sm text-slate-600 mt-1">{item.desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Services Summary */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-10">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-emerald-950">અમારી મુખ્ય કાપણી સેવાઓ</h2>
          <p className="text-slate-600 mt-2">તમામ પ્રકારના શિયાળુ અને ચોમાસુ પાકની આધુનિક હાર્વેસ્ટિંગ સુવિધા</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {crops.map((c, i) => (
            <div key={i} className="bg-white rounded-2xl p-6 border border-slate-200 hover:border-emerald-400 hover:shadow-md transition">
              <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
                <Wheat className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-xl text-slate-900">{c.name}</h3>
              <p className="text-sm text-slate-600 mt-1">{c.desc}</p>
            </div>
          ))}
        </div>

        <div className="text-center mt-8">
          <Link href="/services" className="inline-flex items-center gap-2 text-emerald-700 font-bold hover:underline">
            બધી સેવાઓ અને મશીન વિગતો જુઓ <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Gallery Preview */}
      <section className="bg-emerald-50/70 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-emerald-950">હાર્વેસ્ટર અને ખેતર ગેલેરી</h2>
              <p className="text-slate-600 mt-1">ખેડૂતોના ખેતરમાં ચાલતા હાર્વેસ્ટરના લાઇવ ફોટા</p>
            </div>
            <Link href="/gallery" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 text-white font-bold text-sm hover:bg-emerald-800 w-fit">
              બધા ફોટા જુઓ (૧૫+)
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {slides.map((s, i) => (
              <Link key={i} href="/gallery" className="group rounded-2xl overflow-hidden bg-white shadow-sm border border-emerald-100">
                <div className="h-56 overflow-hidden">
                  <img src={s.image} alt={s.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-slate-900">{s.title}</h3>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
