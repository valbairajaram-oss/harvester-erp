"use client";

import { useState } from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { X } from "lucide-react";

const galleryPhotos = [
  { id: 1, title: "મહાદેવ હાર્વેસ્ટર ફ્લીટ — સવારની તૈયારી", category: "અમારા મશીન", image: "/images/hero-fleet.jpg" },
  { id: 2, title: "ઘઉંના સોનેરી ખેતરમાં ઝડપી કાપણી", category: "ઘઉંની કાપણી", image: "/images/gallery-wheat.jpg" },
  { id: 3, title: "ખેડૂતોની હાજરીમાં લાઇવ હાર્વેસ્ટિંગ", category: "ખેતરમાં કામ", image: "/images/gallery-farmer.jpg" },
  { id: 4, title: "પ્રીત 987 કમ્બાઇન હાર્વેસ્ટર", category: "અમારા મશીન", image: "/images/hero-fleet.jpg" },
  { id: 5, title: "લાલપુર ગામમાં ઘઉં કાપણી સીઝન", category: "ઘઉંની કાપણી", image: "/images/gallery-wheat.jpg" },
  { id: 6, title: "સિંગચ ગામના ખેડૂતો સાથે ટીમ", category: "ખેતરમાં કામ", image: "/images/gallery-farmer.jpg" },
  { id: 7, title: "વિશાલ 435 હાર્વેસ્ટર ખેતરમાં", category: "અમારા મશીન", image: "/images/gallery-wheat.jpg" },
  { id: 8, title: "બેરાજા ગામ ઘઉં અને રાયડો કાપણી", category: "ઘઉંની કાપણી", image: "/images/hero-fleet.jpg" },
  { id: 9, title: "ખેતરના શેઢે ખેડૂતો અને ડ્રાઈવર", category: "ખેતરમાં કામ", image: "/images/gallery-farmer.jpg" },
  { id: 10, title: "સોનાલિકા હાર્વેસ્ટર ફુલ સ્પીડ કામ", category: "અમારા મશીન", image: "/images/gallery-wheat.jpg" },
  { id: 11, title: "જામનગર ગ્રામ્યમાં સવારનું કામ", category: "ખેતરમાં કામ", image: "/images/hero-fleet.jpg" },
  { id: 12, title: "શુદ્ધ દાણા અને ચોખ્ખો પાક", category: "ઘઉંની કાપણી", image: "/images/gallery-wheat.jpg" },
  { id: 13, title: "ધ્રોલ તાલુકામાં હાર્વેસ્ટર સર્વિસ", category: "ખેતરમાં કામ", image: "/images/gallery-farmer.jpg" },
  { id: 14, title: "ટ્રેક્ટર ટ્રોલીમાં દાણા લોડિંગ", category: "ખેતરમાં કામ", image: "/images/gallery-wheat.jpg" },
  { id: 15, title: "સીઝન માટે ફુલ સર્વિસ કરેલ મશીન", category: "અમારા મશીન", image: "/images/hero-fleet.jpg" },
];

const categories = ["બધા", "ઘઉંની કાપણી", "ખેતરમાં કામ", "અમારા મશીન"];

export default function GalleryPage() {
  const [filter, setFilter] = useState("બધા");
  const [selected, setSelected] = useState<(typeof galleryPhotos)[0] | null>(null);

  const items = filter === "બધા" ? galleryPhotos : galleryPhotos.filter((p) => p.category === filter);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-emerald-950">હાર્વેસ્ટર અને ખેતર ગેલેરી</h1>
          <p className="text-slate-600 mt-2">ખેડૂતોના ખેતરમાં ચાલતા અમારા હાર્વેસ્ટરના ૧૫+ ફોટા</p>
        </div>

        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setFilter(c)}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition ${
                filter === c
                  ? "bg-emerald-700 text-white shadow"
                  : "bg-white text-slate-700 border border-slate-200 hover:border-emerald-400"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => setSelected(item)}
              className="group text-left bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-md transition"
            >
              <div className="h-56 overflow-hidden">
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
              </div>
              <div className="p-4">
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                  {item.category}
                </span>
                <h3 className="font-bold text-slate-900 mt-2">{item.title}</h3>
              </div>
            </button>
          ))}
        </div>
      </main>

      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setSelected(null)}
        >
          <div className="relative max-w-4xl w-full bg-white rounded-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setSelected(null)}
              className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white hover:bg-black"
              aria-label="બંધ કરો"
            >
              <X className="w-5 h-5" />
            </button>
            <img src={selected.image} alt={selected.title} className="w-full max-h-[75vh] object-contain bg-black" />
            <div className="p-4">
              <span className="text-xs font-bold text-emerald-700">{selected.category}</span>
              <h3 className="font-bold text-lg text-slate-900">{selected.title}</h3>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
