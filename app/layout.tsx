import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "મહાદેવ હાર્વેસ્ટર સર્વિસ | Harvester ERP",
  description: "સૌરાષ્ટ્ર અને ગુજરાતમાં આધુનિક હાર્વેસ્ટર દ્વારા ઘઉં, રાયડો, સોયાબીન, મગ, તલ અને ચોખાની ઝડપી અને શુદ્ધ કાપણી સેવા.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="gu" suppressHydrationWarning>
      <body suppressHydrationWarning className="min-h-screen flex flex-col antialiased bg-slate-50 text-slate-900">
        {children}
      </body>
    </html>
  );
}
