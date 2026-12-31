import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Link from "next/link";
import { Wheat, Tractor, PhoneCall } from "lucide-react";

const services = [
  { name: "ઘઉં (Wheat)", detail: "ઓછામાં ઓછા દાણા બગાડ સાથે ચોખ્ખા ઘઉંની ઝડપી કાપણી." },
  { name: "રાયડો (Mustard)", detail: "રાયડાના ઝીણા દાણા સાચવીને ઉચ્ચ ગુણવત્તાવાળું થ્રેસિંગ." },
  { name: "સોયાબીન (Soybean)", detail: "નીચા કટર બાર સેટિંગ સાથે સોયાબીનની સંપૂર્ણ કાપણી." },
  { name: "મગ (Green Gram)", detail: "ચોમાસુ અને ઉનાળુ મગ માટે ખાસ એડજસ્ટમેન્ટ સાથે કાપણી." },
  { name: "તલ (Sesame)", detail: "તલના પાકની સફાઈદાર અને સમયસર કાપણી." },
  { name: "અડદ અને ચોખા", detail: "ભીના કે ભારે ખેતરોમાં પણ સરળતાથી ચાલતા મશીન." },
];

export default function ServicesPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-emerald-950">અમારી કાપણી સેવાઓ</h1>
          <p className="text-slate-600 mt-3">
            અમારી પાસે પ્રીત, વિશાલ અને સોનાલિકા જેવા આધુનિક કમ્બાઇન હાર્વેસ્ટર ઉપલબ્ધ છે. દરેક પાક માટે અલગ-અલગ જાળી અને સેટિંગ દ્વારા શુદ્ધ કાપણી કરવામાં આવે છે.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-14">
          {services.map((s, i) => (
            <div key={i} className="bg-white rounded-2xl p-6 border border-emerald-100 shadow-sm">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
                <Wheat className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">{s.name}</h2>
              <p className="text-sm text-slate-600 mt-2">{s.detail}</p>
            </div>
          ))}
        </div>

        <div className="bg-emerald-900 text-white rounded-3xl p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <Tractor className="w-12 h-12 text-amber-400 shrink-0" />
            <div>
              <h3 className="text-2xl font-bold">તમારા ખેતરમાં કાપણી માટે સંપર્ક કરો</h3>
              <p className="text-emerald-200 text-sm mt-1">ગામ, વીઘા અને પાકની વિગત WhatsApp પર મોકલો — અમારી ટીમ તરત સંપર્ક કરશે.</p>
            </div>
          </div>
          <Link href="/contact" className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold shrink-0">
            <PhoneCall className="w-5 h-5" />
            WhatsApp સંપર્ક કરો
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
