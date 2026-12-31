import Link from "next/link";
import { Tractor, Phone, MapPin } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-emerald-950 text-emerald-100 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
              <Tractor className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg text-white">મહાદેવ હાર્વેસ્ટર સર્વિસ</span>
          </div>
          <p className="text-sm text-emerald-200/80 leading-relaxed">
            ઘઉં, રાયડો, સોયાબીન, મગ, તલ, અડદ અને ચોખાની આધુનિક મશીનો દ્વારા સમયસર અને શુદ્ધ કાપણી સેવા.
          </p>
        </div>

        <div>
          <h3 className="font-bold text-white mb-3">ઝડપી લિંક્સ</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/" className="hover:text-amber-400">હોમ</Link></li>
            <li><Link href="/services" className="hover:text-amber-400">અમારી સેવાઓ</Link></li>
            <li><Link href="/gallery" className="hover:text-amber-400">હાર્વેસ્ટર ગેલેરી</Link></li>
            <li><Link href="/about" className="hover:text-amber-400">અમારા વિશે</Link></li>
            <li><Link href="/contact" className="hover:text-amber-400">સંપર્ક કરો (WhatsApp)</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-bold text-white mb-3">સંપર્ક માહિતી</h3>
          <div className="space-y-2 text-sm text-emerald-200/90">
            <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-amber-400" /> +91 98765 43210</p>
            <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-amber-400" /> જામનગર / લાલપુર, ગુજરાત</p>
          </div>
        </div>
      </div>
      <div className="border-t border-emerald-900 py-4 text-center text-xs text-emerald-300/70">
        © {new Date().getFullYear()} મહાદેવ હાર્વેસ્ટર સર્વિસ. બધા હક્કો સુરક્ષિત.
      </div>
    </footer>
  );
}
