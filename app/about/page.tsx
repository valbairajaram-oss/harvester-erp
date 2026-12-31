import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ShieldCheck, Users, Wrench } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center mb-14">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-emerald-950 mb-4">અમારા વિશે — મહાદેવ હાર્વેસ્ટર સર્વિસ</h1>
            <p className="text-slate-700 leading-relaxed mb-4">
              અમે છેલ્લા ઘણા વર્ષોથી ગુજરાતના ખેડૂતોને આધુનિક કમ્બાઇન હાર્વેસ્ટર દ્વારા સમયસર અને ભરોસાપાત્ર કાપણી સેવા આપી રહ્યા છીએ. અમારી પાસે પ્રીત, વિશાલ અને સોનાલિકા જેવા ૪+ મશીનોનો કાફલો છે.
            </p>
            <p className="text-slate-700 leading-relaxed">
              અમારું લક્ષ્ય ખેડૂતોનો સમય બચાવવું, પાકનો બગાડ અટકાવવો અને પારદર્શક હિસાબ સાથે ઉત્તમ સેવા આપવી છે.
            </p>
          </div>
          <div className="rounded-3xl overflow-hidden shadow-lg border border-emerald-100">
            <img src="/images/gallery-farmer.jpg" alt="ખેડૂતો સાથે હાર્વેસ્ટર ટીમ" className="w-full h-80 object-cover" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: Users, title: "અનુભવી સ્ટાફ અને ડ્રાઈવર", desc: "પંજાબ અને ગુજરાતના કુશળ ડ્રાઈવરો તથા મશીન સાથે વિશ્વાસુ સ્ટાફ." },
            { icon: Wrench, title: "નિયમિત મેઇન્ટેનન્સ", desc: "દરેક સીઝન પહેલાં અને દરમિયાન મશીનની સંપૂર્ણ સર્વિસ." },
            { icon: ShieldCheck, title: "૧૦૦% વિશ્વાસપાત્ર કામ", desc: "સમયસર ખેતરે પહોંચીને ચોખ્ખી કાપણી અને પાકું બિલ." },
          ].map((c, i) => (
            <div key={i} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <c.icon className="w-8 h-8 text-emerald-700 mb-3" />
              <h3 className="font-bold text-lg text-slate-900">{c.title}</h3>
              <p className="text-sm text-slate-600 mt-1">{c.desc}</p>
            </div>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}
