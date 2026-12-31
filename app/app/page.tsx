"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Tractor, LogOut, PlusCircle, Receipt, CalendarCheck, CheckCircle2, XCircle,
  Download, Filter, Users, Settings, MessageCircle, Wifi, WifiOff, RefreshCw,
  Shield, Wrench, PhoneCall, KeyRound, Edit3, Loader2
} from "lucide-react";
import { enqueueOfflineItem, getOfflineQueue, syncOfflineQueue } from "@/lib/offlineSync";
import PasswordInput from "@/components/PasswordInput";

interface UserSession {
  id: string;
  companyId: string;
  companyName: string;
  name: string;
  phone: string;
  email: string | null;
  role: "super_admin" | "admin" | "staff";
  canViewAll: boolean;
  assignedMachineId: string | null;
}

interface MasterData {
  machines: { id: string; name: string; model?: string; numberPlate?: string }[];
  crops: { id: string; name: string; defaultRate: number }[];
  villages: { id: string; name: string }[];
  drivers: { id: string; name: string; phone?: string; assignedMachine?: { name: string } }[];
  staffUsers: { id: string; name: string; role: string; phone: string }[];
}

export default function ErpAppPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"home" | "work" | "expense" | "bookings" | "approvals" | "reports" | "masters" | "profile">("home");
  const [toast, setToast] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [offlineCount, setOfflineCount] = useState(0);

  const [masters, setMasters] = useState<MasterData>({
    machines: [], crops: [], villages: [], drivers: [], staffUsers: [],
  });
  const [dashboard, setDashboard] = useState<{
    summary: Record<string, number>;
    cashLedgers: Array<{ userId: string; name: string; role: string; collected: number; spent: number; handedOver: number; receivedTransfers: number; cashInHand: number }>;
    machineStats: Array<{ machineId: string; name: string; vigha: number; income: number; diesel: number; liters: number; expense: number; netProfit: number }>;
    maintenances: Array<{ id: string; serviceType: string; machine: { name: string }; nextDueHours?: number; cost: number }>;
  } | null>(null);

  const [works, setWorks] = useState<Array<Record<string, unknown>>>([]);
  const [expenses, setExpenses] = useState<Array<Record<string, unknown>>>([]);
  const [bookings, setBookings] = useState<Array<Record<string, unknown>>>([]);
  const [transfers, setTransfers] = useState<Array<Record<string, unknown>>>([]);
  const [editRequests, setEditRequests] = useState<Array<Record<string, unknown>>>([]);
  const [usersList, setUsersList] = useState<Array<Record<string, unknown>>>([]);
  const [companies, setCompanies] = useState<Array<Record<string, unknown>>>([]);

  // Filters
  const [fFrom, setFFrom] = useState("");
  const [fTo, setFTo] = useState("");
  const [fMachine, setFMachine] = useState("");
  const [fCrop, setFCrop] = useState("");
  const [fStatus, setFStatus] = useState("");

  // Work Entry Form
  const [wFarmer, setWFarmer] = useState("");
  const [wPhone, setWPhone] = useState("");
  const [wVillage, setWVillage] = useState("");
  const [wCrop, setWCrop] = useState("");
  const [wVigha, setWVigha] = useState("");
  const [wRate, setWRate] = useState("1000");
  const [wPaid, setWPaid] = useState("");
  const [wMachine, setWMachine] = useState("");
  const [wReceivedBy, setWReceivedBy] = useState("");
  const [wBookingId, setWBookingId] = useState("");
  const [lastWorkBill, setLastWorkBill] = useState<{ farmer: string; phone: string; crop: string; vigha: number; rate: number; total: number; paid: number; pending: number } | null>(null);

  // Expense Form
  const [eCat, setECat] = useState("diesel");
  const [eAmount, setEAmount] = useState("");
  const [eMachine, setEMachine] = useState("");
  const [eDriver, setEDriver] = useState("");
  const [ePump, setEPump] = useState("");
  const [eLiters, setELiters] = useState("");
  const [eBillNo, setEBillNo] = useState("");
  const [eNote, setENote] = useState("");

  // Cash Handover Form
  const [tToUser, setTToUser] = useState("");
  const [tAmount, setTAmount] = useState("");
  const [tNote, setTNote] = useState("");

  // Booking Form
  const [bFarmer, setBFarmer] = useState("");
  const [bPhone, setBPhone] = useState("");
  const [bVillage, setBVillage] = useState("");
  const [bCrop, setBCrop] = useState("ઘઉં");
  const [bVigha, setBVigha] = useState("");
  const [bMachine, setBMachine] = useState("");

  // Edit Request Modal
  const [editModal, setEditModal] = useState<{ type: "work" | "expense"; id: string; label: string } | null>(null);
  const [editNewAmount, setEditNewAmount] = useState("");
  const [editReason, setEditReason] = useState("");

  // Master & User Forms
  const [mType, setMType] = useState<"machine" | "crop" | "village" | "driver">("machine");
  const [mName, setMName] = useState("");
  const [mExtra, setMExtra] = useState("");
  const [uName, setUName] = useState("");
  const [uPhone, setUPhone] = useState("");
  const [uEmail, setUEmail] = useState("");
  const [uPassword, setUPassword] = useState("");
  const [uPin, setUPin] = useState("");
  const [uViewAll, setUViewAll] = useState(false);

  // Company Form (Super Admin)
  const [cName, setCName] = useState("");
  const [cOwner, setCOwner] = useState("");
  const [cPhone, setCPhone] = useState("");
  const [cPass, setCPass] = useState("");

  // Profile Password & PIN Change
  const [curPass, setCurPass] = useState("");
  const [newPass, setNewPass] = useState("");
  const [newPin, setNewPin] = useState("");

  const showMsg = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 4000);
  };

  const loadAll = useCallback(async (u: UserSession) => {
    const q = new URLSearchParams();
    if (fFrom) q.set("fromDate", fFrom);
    if (fTo) q.set("toDate", fTo);
    if (fMachine) q.set("machineId", fMachine);
    if (fCrop) q.set("cropName", fCrop);
    if (fStatus) q.set("status", fStatus);

    const [mRes, dRes, wRes, eRes, bRes, tRes, erRes] = await Promise.all([
      fetch("/api/masters"),
      fetch("/api/dashboard"),
      fetch(`/api/work-entries?${q.toString()}`),
      fetch(`/api/expenses?${q.toString()}`),
      fetch("/api/bookings?status=pending"),
      fetch("/api/transfers"),
      fetch("/api/edit-requests"),
    ]);

    if (mRes.ok) {
      const mData = await mRes.json();
      setMasters(mData);
      if (mData.crops?.length && !wCrop) {
        setWCrop(mData.crops[0].name);
        setWRate(String(mData.crops[0].defaultRate));
      }
      if (mData.machines?.length && !wMachine) {
        setWMachine(u.assignedMachineId || mData.machines[0].id);
        setEMachine(u.assignedMachineId || mData.machines[0].id);
      }
    }
    if (dRes.ok) setDashboard(await dRes.json());
    if (wRes.ok) setWorks((await wRes.json()).entries || []);
    if (eRes.ok) setExpenses((await eRes.json()).expenses || []);
    if (bRes.ok) setBookings((await bRes.json()).bookings || []);
    if (tRes.ok) setTransfers((await tRes.json()).transfers || []);
    if (erRes.ok) setEditRequests((await erRes.json()).requests || []);

    if (u.role === "admin" || u.role === "super_admin") {
      const uRes = await fetch("/api/users");
      if (uRes.ok) setUsersList((await uRes.json()).users || []);
    }
    if (u.role === "super_admin") {
      const cRes = await fetch("/api/companies");
      if (cRes.ok) setCompanies((await cRes.json()).companies || []);
    }
  }, [fFrom, fTo, fMachine, fCrop, fStatus, wCrop, wMachine]);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    setOfflineCount(getOfflineQueue().length);

    const onOnline = async () => {
      setIsOnline(true);
      const res = await syncOfflineQueue();
      setOfflineCount(res.remaining);
      if (res.synced > 0) showMsg(`${res.synced} ઓફલાઇન એન્ટ્રી સર્વર પર સિંક થઈ ગઈ!`);
    };
    const onOffline = () => setIsOnline(false);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    (async () => {
      const res = await fetch("/api/auth/me");
      if (!res.ok) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      setUser(data.user);
      setWReceivedBy(data.user.id);
      await loadAll(data.user);
      setLoading(false);
    })();

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, [router, loadAll]);

  const logout = async () => {
    await fetch("/api/auth/me", { method: "POST" });
    router.push("/login");
  };

  const handleWorkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const total = Number(wVigha) * Number(wRate);
      const paid = Number(wPaid || 0);
      const payload = {
        farmerName: wFarmer,
        farmerPhone: wPhone,
        village: wVillage,
        cropName: wCrop,
        vigha: Number(wVigha),
        rate: Number(wRate),
        paidAmount: paid,
        machineId: wMachine,
        receivedByUserId: wReceivedBy || user?.id,
        bookingId: wBookingId || undefined,
      };

      if (!navigator.onLine) {
        enqueueOfflineItem("/api/work-entries", payload);
        setOfflineCount(getOfflineQueue().length);
        showMsg("નેટવર્ક નથી — એન્ટ્રી ઓફલાઇન સેવ થઈ ગઈ!");
        return;
      }

      const res = await fetch("/api/work-entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setLastWorkBill({
          farmer: wFarmer,
          phone: wPhone,
          crop: wCrop,
          vigha: Number(wVigha),
          rate: Number(wRate),
          total,
          paid,
          pending: Math.max(0, total - paid),
        });
        setWFarmer(""); setWPhone(""); setWVigha(""); setWPaid(""); setWBookingId("");
        showMsg("નવી કામની એન્ટ્રી સેવ થઈ ગઈ!");
        if (user) loadAll(user);
      } else {
        const err = await res.json();
        showMsg(err.error || "ભૂલ આવી.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const payload = {
        categoryType: eCat,
        amount: Number(eAmount),
        machineId: eMachine,
        driverId: eCat === "driver_advance" ? eDriver : null,
        pumpName: eCat === "diesel" ? ePump : null,
        liters: eCat === "diesel" && eLiters ? Number(eLiters) : null,
        billNumber: eCat === "diesel" ? eBillNo : null,
        note: eNote,
      };

      if (!navigator.onLine) {
        enqueueOfflineItem("/api/expenses", payload);
        setOfflineCount(getOfflineQueue().length);
        showMsg("ખર્ચ ઓફલાઇન સેવ થઈ ગયો!");
        return;
      }

      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setEAmount(""); setEPump(""); setELiters(""); setEBillNo(""); setENote("");
        showMsg("ખર્ચ એન્ટ્રી સેવ થઈ ગઈ!");
        if (user) loadAll(user);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/transfers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toUserId: tToUser, amount: Number(tAmount), note: tNote }),
      });
      if (res.ok) {
        setTAmount(""); setTNote("");
        showMsg("રોકડ જમા રિક્વેસ્ટ મોકલી! સામેવાળા Approve કરશે એટલે Confirm થશે.");
        if (user) loadAll(user);
      } else {
        showMsg((await res.json()).error || "ભૂલ આવી.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const approveTransfer = async (id: string, action: "approved" | "rejected") => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/transfers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      if (res.ok) {
        showMsg(action === "approved" ? "રોકડ જમા મંજૂર (Confirm) થઈ!" : "રિક્વેસ્ટ રદ કરી.");
        if (user) loadAll(user);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const approveEditReq = async (id: string, action: "approved" | "rejected") => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/edit-requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      if (res.ok) {
        showMsg(action === "approved" ? "એડિટ રિક્વેસ્ટ મંજૂર થઈ!" : "રિક્વેસ્ટ રદ કરી.");
        if (user) loadAll(user);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const submitEditRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal || submitting) return;
    setSubmitting(true);
    try {
      const proposedChanges =
        editModal.type === "work" ? { paidAmount: Number(editNewAmount) } : { amount: Number(editNewAmount) };
      const res = await fetch("/api/edit-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entryType: editModal.type,
          entryId: editModal.id,
          proposedChanges,
          reason: editReason,
        }),
      });
      if (res.ok) {
        setEditModal(null); setEditNewAmount(""); setEditReason("");
        showMsg("એડિટ રિક્વેસ્ટ Admin ને મોકલી દેવાઈ છે!");
        if (user) loadAll(user);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const markWorkPaid = async (id: string) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/work-entries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, markPaid: true }),
      });
      if (res.ok) {
        showMsg("બાકી પેમેન્ટ જમા (Done) થઈ ગયું!");
        if (user) loadAll(user);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const sendWhatsAppBill = (b: { farmer: string; phone?: string; crop: string; vigha: number; rate: number; total: number; paid: number; pending: number }) => {
    const msg = `🚜 *${user?.companyName || "મહાદેવ હાર્વેસ્ટર"}*\nખેડૂત: ${b.farmer}\nપાક: ${b.crop}\nવીઘા: ${b.vigha} × ₹${b.rate}\nકુલ રકમ: ₹${b.total}\nમળેલ: ₹${b.paid}\nબાકી: ₹${b.pending}\nઆભાર!`;
    const num = b.phone ? `91${b.phone.replace(/\D/g, "").slice(-10)}` : "";
    window.open(`https://wa.me/${num}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  if (loading || !user) {
    return <div className="min-h-screen flex items-center justify-center text-emerald-800 font-bold">લોડ થઈ રહ્યું છે...</div>;
  }

  const isAdmin = user.role === "admin" || user.role === "super_admin";

  return (
    <div className="min-h-screen bg-slate-100 pb-20">
      {/* Top Bar */}
      <header className="bg-emerald-900 text-white sticky top-0 z-40 shadow">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Tractor className="w-7 h-7 text-amber-400" />
            <div>
              <div className="font-bold text-base leading-tight">{user.companyName}</div>
              <div className="text-[11px] text-emerald-200">
                {user.name} • {user.role === "super_admin" ? "Super Admin" : user.role === "admin" ? "Admin" : user.canViewAll ? "Staff (View All)" : "Staff"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${isOnline ? "bg-emerald-700 text-emerald-100" : "bg-red-600 text-white"}`}>
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {isOnline ? "ઓનલાઇન" : "ઓફલાઇન"}
            </span>
            {offlineCount > 0 && (
              <button
                onClick={async () => { const r = await syncOfflineQueue(); setOfflineCount(r.remaining); if (user) loadAll(user); }}
                className="px-2.5 py-1 rounded-full bg-amber-500 text-xs font-bold flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> સિંક ({offlineCount})
              </button>
            )}
            <button onClick={logout} className="p-2 rounded-lg bg-emerald-800 hover:bg-emerald-700" title="લોગઆઉટ">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-emerald-950/60 border-t border-emerald-800 overflow-x-auto">
          <div className="max-w-7xl mx-auto px-4 flex gap-1 py-1.5 text-xs sm:text-sm font-bold whitespace-nowrap">
            {[
              { id: "home", label: "ડેશબોર્ડ" },
              { id: "bookings", label: `બુકિંગ (${bookings.length})` },
              { id: "work", label: "નવી એન્ટ્રી" },
              { id: "expense", label: "ખર્ચ" },
              { id: "approvals", label: `એપ્રૂવલ (${(dashboard?.summary?.pendingTransfersCount || 0) + editRequests.filter((r) => r.status === "pending").length})` },
              ...(isAdmin || user.canViewAll ? [{ id: "reports", label: "રિપોર્ટ્સ & ફિલ્ટર" }] : []),
              ...(isAdmin ? [{ id: "masters", label: "માસ્ટર & યુઝર્સ" }] : []),
              { id: "profile", label: "સેટિંગ્સ / PIN" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={`px-3.5 py-2 rounded-lg transition ${tab === t.id ? "bg-amber-500 text-white" : "text-emerald-200 hover:bg-emerald-800"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-900 text-white px-5 py-3.5 rounded-xl shadow-2xl font-bold text-sm border border-amber-400 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-amber-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {submitting && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 text-white px-4 py-2 rounded-full shadow-lg text-xs font-bold flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-amber-400" /> પ્રોસેસ થાય છે...
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* HOME TAB */}
        {tab === "home" && (
          <div className="space-y-6">
            {/* Simple 3-Button Staff Dashboard */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <button onClick={() => setTab("bookings")} className="bg-amber-500 hover:bg-amber-600 text-white p-6 rounded-2xl shadow-md flex items-center gap-4 text-left transition">
                <CalendarCheck className="w-10 h-10 shrink-0" />
                <div>
                  <div className="text-xl font-extrabold">૧. બુકિંગ (To-Do)</div>
                  <div className="text-xs text-amber-100 mt-0.5">આજના ગામ અને ખેડૂત ({bookings.length} બાકી)</div>
                </div>
              </button>
              <button onClick={() => setTab("work")} className="bg-emerald-700 hover:bg-emerald-800 text-white p-6 rounded-2xl shadow-md flex items-center gap-4 text-left transition">
                <PlusCircle className="w-10 h-10 shrink-0" />
                <div>
                  <div className="text-xl font-extrabold">૨. નવી આવક / કામ</div>
                  <div className="text-xs text-emerald-100 mt-0.5">વીઘા × ભાવ અને WhatsApp બિલ</div>
                </div>
              </button>
              <button onClick={() => setTab("expense")} className="bg-slate-800 hover:bg-slate-900 text-white p-6 rounded-2xl shadow-md flex items-center gap-4 text-left transition">
                <Receipt className="w-10 h-10 shrink-0" />
                <div>
                  <div className="text-xl font-extrabold">૩. ખર્ચ / ડીઝલ</div>
                  <div className="text-xs text-slate-300 mt-0.5">ડીઝલ, ડ્રાઈવર ઉપાડ, રિપેરિંગ</div>
                </div>
              </button>
            </div>

            {/* Summary Cards */}
            {dashboard && (
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                  { label: "કુલ કામ (બિલિંગ)", val: `₹${dashboard.summary.totalBilling.toLocaleString()}`, color: "text-slate-900" },
                  { label: "રોકડ મળી (Paid)", val: `₹${dashboard.summary.totalCollected.toLocaleString()}`, color: "text-emerald-700" },
                  { label: "બાકી ઉઘરાણી (Baki)", val: `₹${dashboard.summary.totalPending.toLocaleString()}`, color: "text-red-600" },
                  { label: "કુલ ખર્ચ (ડીઝલ+અન્ય)", val: `₹${dashboard.summary.totalExpense.toLocaleString()}`, color: "text-amber-700" },
                  { label: "ચોખ્ખો નફો", val: `₹${dashboard.summary.netProfit.toLocaleString()}`, color: "text-emerald-800" },
                ].map((c, i) => (
                  <div key={i} className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
                    <div className="text-xs font-bold text-slate-500">{c.label}</div>
                    <div className={`text-xl font-extrabold mt-1 ${c.color}`}>{c.val}</div>
                  </div>
                ))}
              </div>
            )}

            {/* Live Cash Ledger & Cash Handover */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <h2 className="font-bold text-lg text-slate-900 mb-3">કોની પાસે કેટલી રોકડ પડી છે? (Live Cash Ledger)</h2>
                <div className="space-y-2.5">
                  {dashboard?.cashLedgers.map((l) => (
                    <div key={l.userId} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{l.name}</div>
                        <div className="text-xs text-slate-500">મળ્યા: ₹{l.collected} | ખર્ચ: ₹{l.spent} | જમા: ₹{l.handedOver}</div>
                      </div>
                      <div className="text-base font-extrabold text-emerald-700">₹{l.cashInHand.toLocaleString()}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cash Handover Form */}
              <form onSubmit={handleTransferSubmit} className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
                <h2 className="font-bold text-lg text-slate-900">રોકડ જમા / ટ્રાન્સફર (Approval સાથે)</h2>
                <p className="text-xs text-slate-500">તમે જેમને પૈસા આપો તે સિલેક્ટ કરો — સામેવાળા Approve કરશે એટલે તરત જ ખાતામાં જમા થશે.</p>
                <select required value={tToUser} onChange={(e) => setTToUser(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                  <option value="">-- પૈસા લેનાર પસંદ કરો --</option>
                  {masters.staffUsers.filter((u) => u.id !== user.id).map((u) => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
                <input required type="number" value={tAmount} onChange={(e) => setTAmount(e.target.value)} placeholder="રકમ ₹" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                <input value={tNote} onChange={(e) => setTNote(e.target.value)} placeholder="નોંધ (દા.ત. સાંજનો હિસાબ)" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                <button className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm">
                  રોકડ જમા રિક્વેસ્ટ મોકલો
                </button>
              </form>
            </div>

            {/* Machine-wise Diesel & Profit */}
            {dashboard?.machineStats && (
              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
                <h2 className="font-bold text-lg text-slate-900 mb-3">મશીન વાઇઝ આવક, ડીઝલ એવરેજ અને નફો</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                      <tr>
                        <th className="p-3">મશીન</th>
                        <th className="p-3">કુલ વીઘા</th>
                        <th className="p-3">કુલ આવક</th>
                        <th className="p-3">ડીઝલ (₹ / લિટર)</th>
                        <th className="p-3">કુલ ખર્ચ</th>
                        <th className="p-3">નફો</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dashboard.machineStats.map((m) => (
                        <tr key={m.machineId} className="border-t border-slate-100">
                          <td className="p-3 font-bold">{m.name}</td>
                          <td className="p-3">{m.vigha}</td>
                          <td className="p-3 text-emerald-700 font-bold">₹{m.income.toLocaleString()}</td>
                          <td className="p-3">₹{m.diesel.toLocaleString()} ({m.liters} L)</td>
                          <td className="p-3 text-amber-700">₹{m.expense.toLocaleString()}</td>
                          <td className="p-3 font-extrabold text-emerald-800">₹{m.netProfit.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* WORK ENTRY TAB */}
        {tab === "work" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={handleWorkSubmit} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h2 className="font-extrabold text-xl text-slate-900">નવી કામ / આવકની એન્ટ્રી</h2>
              {lastWorkBill && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
                  <div className="text-sm text-emerald-900">
                    <strong>{lastWorkBill.farmer}</strong> — કુલ ₹{lastWorkBill.total} (બાકી ₹{lastWorkBill.pending})
                  </div>
                  <button type="button" onClick={() => sendWhatsAppBill(lastWorkBill)} className="px-3 py-2 rounded-lg bg-green-600 text-white text-xs font-bold flex items-center gap-1.5 shrink-0">
                    <MessageCircle className="w-4 h-4" /> WhatsApp બિલ
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">પાક *</label>
                  <select
                    value={wCrop}
                    onChange={(e) => {
                      setWCrop(e.target.value);
                      const found = masters.crops.find((c) => c.name === e.target.value);
                      if (found) setWRate(String(found.defaultRate));
                    }}
                    className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                  >
                    {masters.crops.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">હાર્વેસ્ટર મશીન *</label>
                  <select value={wMachine} onChange={(e) => setWMachine(e.target.value)} className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                    {masters.machines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input required value={wFarmer} onChange={(e) => setWFarmer(e.target.value)} placeholder="ખેડૂતનું નામ *" className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                <input required value={wVillage} onChange={(e) => setWVillage(e.target.value)} placeholder="ગામનું નામ *" list="villages-list" className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                <datalist id="villages-list">
                  {masters.villages.map((v) => <option key={v.id} value={v.name} />)}
                </datalist>
                <input value={wPhone} onChange={(e) => setWPhone(e.target.value)} placeholder="મોબાઇલ નંબર" className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">વીઘા *</label>
                  <input required type="number" step="0.01" value={wVigha} onChange={(e) => setWVigha(e.target.value)} placeholder="2.5" className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">ભાવ (₹/વીઘા) *</label>
                  <input required type="number" value={wRate} onChange={(e) => setWRate(e.target.value)} className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">કુલ રકમ</label>
                  <div className="mt-1 px-3 py-2.5 rounded-xl bg-slate-100 font-extrabold text-emerald-800 text-sm">
                    ₹{(Number(wVigha || 0) * Number(wRate || 0)).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-600">મળેલી રકમ (Paid ₹)</label>
                  <input type="number" value={wPaid} onChange={(e) => setWPaid(e.target.value)} placeholder="0" className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-600">પૈસા કોણે લીધા? (Received By)</label>
                  <select value={wReceivedBy} onChange={(e) => setWReceivedBy(e.target.value)} className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                    {masters.staffUsers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                </div>
              </div>

              <button className="w-full py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold shadow">
                કામની એન્ટ્રી સેવ કરો
              </button>
            </form>

            {/* Recent Work Entries */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
              <h2 className="font-bold text-lg text-slate-900">તાજેતરની કામની એન્ટ્રીઓ</h2>
              <div className="space-y-2.5 max-h-[520px] overflow-y-auto">
                {works.slice(0, 20).map((w) => (
                  <div key={String(w.id)} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900 text-sm">
                        {String(w.farmerName)} ({String(w.village)}) • {String(w.cropName)}
                      </div>
                      <div className="text-xs text-slate-500">
                        {String(w.vigha)} વીઘા × ₹{String(w.rate)} = <strong>₹{String(w.totalAmount)}</strong> | મળ્યા: ₹{String(w.paidAmount)} | બાકી: <span className="text-red-600 font-bold">₹{String(w.pendingAmount)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => sendWhatsAppBill({
                          farmer: String(w.farmerName),
                          phone: w.farmerPhone ? String(w.farmerPhone) : "",
                          crop: String(w.cropName),
                          vigha: Number(w.vigha),
                          rate: Number(w.rate),
                          total: Number(w.totalAmount),
                          paid: Number(w.paidAmount),
                          pending: Number(w.pendingAmount),
                        })}
                        className="p-2 rounded-lg bg-green-50 text-green-700 hover:bg-green-100"
                        title="WhatsApp બિલ"
                      >
                        <MessageCircle className="w-4 h-4" />
                      </button>
                      {!isAdmin && (
                        <button
                          onClick={() => setEditModal({ type: "work", id: String(w.id), label: `${w.farmerName} (₹${w.totalAmount})` })}
                          className="p-2 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                          title="Edit Request"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* EXPENSE TAB */}
        {tab === "expense" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form onSubmit={handleExpenseSubmit} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h2 className="font-extrabold text-xl text-slate-900">ખર્ચની એન્ટ્રી (૪ કેટેગરી)</h2>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: "diesel", label: "૧. ડીઝલ" },
                  { id: "food", label: "૨. ખાવા-પીવાનું" },
                  { id: "driver_advance", label: "૩. ડ્રાઈવર ઉપાડ" },
                  { id: "spare_parts", label: "૪. સ્પેર પાર્ટ્સ/રિપેર" },
                ].map((c) => (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => setECat(c.id)}
                    className={`py-2.5 px-3 rounded-xl text-sm font-bold border transition ${
                      eCat === c.id ? "bg-emerald-700 text-white border-emerald-700" : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <input required type="number" value={eAmount} onChange={(e) => setEAmount(e.target.value)} placeholder="રકમ ₹ *" className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                <select value={eMachine} onChange={(e) => setEMachine(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                  {masters.machines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>

              {eCat === "diesel" && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input value={ePump} onChange={(e) => setEPump(e.target.value)} placeholder="પંપનું નામ/ગામ" className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                  <input type="number" step="0.1" value={eLiters} onChange={(e) => setELiters(e.target.value)} placeholder="લિટર (ઓપ્શનલ)" className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                  <input value={eBillNo} onChange={(e) => setEBillNo(e.target.value)} placeholder="બિલ નં. (ઓપ્શનલ)" className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                </div>
              )}

              {eCat === "driver_advance" && (
                <select value={eDriver} onChange={(e) => setEDriver(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                  <option value="">-- ડ્રાઈવર પસંદ કરો --</option>
                  {masters.drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              )}

              <input value={eNote} onChange={(e) => setENote(e.target.value)} placeholder="વિગત / નોંધ" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
              <button className="w-full py-3.5 rounded-xl bg-slate-900 hover:bg-black text-white font-bold">ખર્ચ સેવ કરો</button>
            </form>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
              <h2 className="font-bold text-lg text-slate-900">તાજેતરના ખર્ચાઓ</h2>
              <div className="space-y-2.5 max-h-[500px] overflow-y-auto">
                {expenses.slice(0, 20).map((ex) => (
                  <div key={String(ex.id)} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-sm text-slate-900">{String(ex.categoryLabel)} • ₹{String(ex.amount)}</div>
                      <div className="text-xs text-slate-500">
                        {ex.pumpName ? `${ex.pumpName} | ` : ""}{ex.liters ? `${ex.liters} L | ` : ""}{String(ex.note || "")}
                      </div>
                    </div>
                    {!isAdmin && (
                      <button
                        onClick={() => setEditModal({ type: "expense", id: String(ex.id), label: `${ex.categoryLabel} ₹${ex.amount}` })}
                        className="p-2 rounded-lg bg-amber-50 text-amber-700"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* BOOKINGS TAB */}
        {tab === "bookings" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch("/api/bookings", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    farmerName: bFarmer, phone: bPhone, village: bVillage, cropName: bCrop,
                    approxVigha: bVigha, assignedMachineId: bMachine || masters.machines[0]?.id,
                  }),
                });
                if (res.ok) {
                  setBFarmer(""); setBPhone(""); setBVillage(""); setBVigha("");
                  showMsg("બુકિંગ ઉમેરાઈ ગયું!");
                  if (user) loadAll(user);
                }
              }}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3"
            >
              <h2 className="font-extrabold text-xl text-slate-900">નવું બુકિંગ ઉમેરો</h2>
              <input required value={bFarmer} onChange={(e) => setBFarmer(e.target.value)} placeholder="ખેડૂતનું નામ *" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
              <div className="grid grid-cols-2 gap-3">
                <input required value={bPhone} onChange={(e) => setBPhone(e.target.value)} placeholder="મોબાઇલ નંબર *" className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                <input required value={bVillage} onChange={(e) => setBVillage(e.target.value)} placeholder="ગામ *" className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input value={bCrop} onChange={(e) => setBCrop(e.target.value)} placeholder="પાક" className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                <input type="number" value={bVigha} onChange={(e) => setBVigha(e.target.value)} placeholder="અંદાજિત વીઘા" className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                <select value={bMachine} onChange={(e) => setBMachine(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                  {masters.machines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
              <button className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold">બુકિંગ સેવ કરો</button>
            </form>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
              <h2 className="font-bold text-lg text-slate-900">આજના પેન્ડિંગ બુકિંગ (To-Do)</h2>
              {bookings.map((b) => (
                <div key={String(b.id)} className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-slate-900">{String(b.farmerName)} — {String(b.village)}</div>
                    <div className="text-xs text-slate-500">{String(b.cropName || "ઘઉં")} • {String(b.approxVigha || "-")} વીઘા • 📞 {String(b.phone)}</div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <a href={`tel:${b.phone}`} className="p-2 rounded-lg bg-emerald-50 text-emerald-700" title="કોલ કરો"><PhoneCall className="w-4 h-4" /></a>
                    <button
                      onClick={() => {
                        setWFarmer(String(b.farmerName)); setWPhone(String(b.phone));
                        setWVillage(String(b.village)); setWCrop(String(b.cropName || "ઘઉં"));
                        setWBookingId(String(b.id)); setTab("work");
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-bold"
                    >
                      કામ પૂરું / એન્ટ્રી
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* APPROVALS TAB */}
        {tab === "approvals" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
              <h2 className="font-bold text-lg text-slate-900">રોકડ જમા એપ્રૂવલ (Cash Handover)</h2>
              {transfers.map((t) => {
                const fromU = t.fromUser as { name: string };
                const toU = t.toUser as { id: string; name: string };
                const canAct = t.status === "pending" && (isAdmin || toU.id === user.id);
                return (
                  <div key={String(t.id)} className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{fromU.name} ➔ {toU.name} : <span className="text-emerald-700">₹{String(t.amount)}</span></div>
                      <div className="text-xs text-slate-500">સ્ટેટસ: <strong>{String(t.status)}</strong> {t.note ? `• ${t.note}` : ""}</div>
                    </div>
                    {canAct && (
                      <div className="flex gap-1.5">
                        <button onClick={() => approveTransfer(String(t.id), "approved")} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Approve</button>
                        <button onClick={() => approveTransfer(String(t.id), "rejected")} className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold flex items-center gap-1"><XCircle className="w-3.5 h-3.5" /> Reject</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
              <h2 className="font-bold text-lg text-slate-900">એન્ટ્રી એડિટ રિક્વેસ્ટ (Entry Edit Approval)</h2>
              {editRequests.map((r) => {
                const reqU = r.requestedBy as { name: string };
                return (
                  <div key={String(r.id)} className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{reqU.name} ({String(r.entryType)})</div>
                      <div className="text-xs text-slate-600">કારણ: {String(r.reason)} | નવું: <code>{String(r.proposedChangesJson)}</code></div>
                      <div className="text-xs text-slate-400">સ્ટેટસ: {String(r.status)}</div>
                    </div>
                    {isAdmin && r.status === "pending" && (
                      <div className="flex gap-1.5">
                        <button onClick={() => approveEditReq(String(r.id), "approved")} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold">Approve</button>
                        <button onClick={() => approveEditReq(String(r.id), "rejected")} className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold">Reject</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* REPORTS & BANK-STATEMENT FILTERS TAB */}
        {tab === "reports" && (
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-extrabold text-xl text-slate-900 flex items-center gap-2">
                <Filter className="w-5 h-5 text-emerald-700" /> બેંક સ્ટેટમેન્ટ ફિલ્ટર્સ & Excel એક્સપોર્ટ
              </h2>
              <a
                href={`/api/reports/export?fromDate=${fFrom}&toDate=${fTo}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-bold hover:bg-emerald-800"
              >
                <Download className="w-4 h-4" /> Excel ડાઉનલોડ (.xlsx)
              </a>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <input type="date" value={fFrom} onChange={(e) => setFFrom(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <input type="date" value={fTo} onChange={(e) => setFTo(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <select value={fMachine} onChange={(e) => setFMachine(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધા મશીન</option>
                {masters.machines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
              <select value={fCrop} onChange={(e) => setFCrop(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધા પાક</option>
                {masters.crops.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
              <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધા પેમેન્ટ</option>
                <option value="pending">ફક્ત બાકી (Pending)</option>
                <option value="paid">ફક્ત મળેલ (Paid)</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="p-3">તારીખ</th>
                    <th className="p-3">ખેડૂત / ગામ</th>
                    <th className="p-3">પાક / મશીન</th>
                    <th className="p-3">વીઘા × ભાવ</th>
                    <th className="p-3">કુલ / બાકી</th>
                    <th className="p-3">એક્શન</th>
                  </tr>
                </thead>
                <tbody>
                  {works.map((w) => (
                    <tr key={String(w.id)} className="border-t border-slate-100">
                      <td className="p-3">{String(w.date).slice(0, 10)}</td>
                      <td className="p-3 font-bold">{String(w.farmerName)} <span className="font-normal text-slate-500">({String(w.village)})</span></td>
                      <td className="p-3">{String(w.cropName)} • {(w.machine as { name?: string })?.name || "-"}</td>
                      <td className="p-3">{String(w.vigha)} × ₹{String(w.rate)}</td>
                      <td className="p-3">₹{String(w.totalAmount)} / <span className="text-red-600 font-bold">₹{String(w.pendingAmount)}</span></td>
                      <td className="p-3">
                        {isAdmin && Number(w.pendingAmount) > 0 && (
                          <button onClick={() => markWorkPaid(String(w.id))} className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold">
                            Mark as Paid
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MASTERS & USER CRUD TAB */}
        {tab === "masters" && isAdmin && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* User CRUD */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await fetch("/api/users", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name: uName, phone: uPhone, email: uEmail, password: uPassword, pin: uPin, canViewAll: uViewAll }),
                  });
                  if (res.ok) {
                    setUName(""); setUPhone(""); setUEmail(""); setUPassword(""); setUPin(""); setUViewAll(false);
                    showMsg("નવો સ્ટાફ ઉમેરાઈ ગયો!");
                    loadAll(user);
                  } else showMsg((await res.json()).error || "ભૂલ.");
                }}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3"
              >
                <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2"><Users className="w-5 h-5 text-emerald-700" /> નવો સ્ટાફ / યુઝર ઉમેરો</h2>
                <input required value={uName} onChange={(e) => setUName(e.target.value)} placeholder="નામ *" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                <div className="grid grid-cols-2 gap-3">
                  <input required value={uPhone} onChange={(e) => setUPhone(e.target.value)} placeholder="મોબાઇલ *" className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                  <input type="email" value={uEmail} onChange={(e) => setUEmail(e.target.value)} placeholder="Email (OTP માટે)" className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <PasswordInput required value={uPassword} onChange={(e) => setUPassword(e.target.value)} placeholder="પાસવર્ડ *" inputClassName="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                  <PasswordInput maxLength={4} value={uPin} onChange={(e) => setUPin(e.target.value.replace(/\D/g, ""))} placeholder="4-Digit PIN (ઓપ્શનલ)" inputClassName="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
                </div>
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <input type="checkbox" checked={uViewAll} onChange={(e) => setUViewAll(e.target.checked)} />
                  સિનિયર સ્ટાફ 'View All' (બધા ખાતા માત્ર જોવાની Read-Only પરમિશન)
                </label>
                <button className="w-full py-2.5 rounded-xl bg-emerald-700 text-white font-bold text-sm">યુઝર સેવ કરો</button>
              </form>

              {/* User List with ViewAll Toggle & PIN Reset & Soft Delete */}
              <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-2.5">
                <h2 className="font-bold text-lg text-slate-900">સ્ટાફ અને યુઝર લિસ્ટ</h2>
                {usersList.map((u) => (
                  <div key={String(u.id)} className="p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{String(u.name)} ({String(u.role)})</div>
                      <div className="text-xs text-slate-500">{String(u.phone)} {u.canViewAll ? "• View All (Read-Only)" : ""}</div>
                    </div>
                    {u.id !== user.id && (
                      <div className="flex gap-1.5">
                        <button
                          onClick={async () => {
                            await fetch("/api/users", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ id: u.id, canViewAll: !u.canViewAll }),
                            });
                            loadAll(user);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 text-xs font-bold"
                        >
                          {u.canViewAll ? "View All બંધ" : "View All આપો"}
                        </button>
                        <button
                          onClick={async () => {
                            await fetch("/api/users", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ id: u.id, forcePinReset: true }),
                            });
                            showMsg("PIN રીસેટ લાગુ કર્યો!");
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold"
                        >
                          PIN Reset
                        </button>
                        <button
                          onClick={async () => {
                            await fetch(`/api/users?id=${u.id}`, { method: "DELETE" });
                            loadAll(user);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-red-100 text-red-700 text-xs font-bold"
                        >
                          બંધ કરો
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Dynamic Masters */}
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch("/api/masters", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    type: mType,
                    name: mName,
                    defaultRate: mType === "crop" ? Number(mExtra || 1000) : undefined,
                    phone: mType === "driver" ? mExtra : undefined,
                    model: mType === "machine" ? mExtra : undefined,
                  }),
                });
                if (res.ok) {
                  setMName(""); setMExtra("");
                  showMsg("માસ્ટર ડેટા ઉમેરાયો!");
                  loadAll(user);
                }
              }}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3"
            >
              <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2"><Wrench className="w-5 h-5 text-emerald-700" /> ડાયનેમિક માસ્ટર સેટઅપ (મશીન, પાક, ગામ, ડ્રાઈવર)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <select value={mType} onChange={(e) => setMType(e.target.value as typeof mType)} className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                  <option value="machine">નવું મશીન (Harvester)</option>
                  <option value="crop">નવો પાક (Crop)</option>
                  <option value="village">નવું ગામ (Village)</option>
                  <option value="driver">નવો ડ્રાઈવર (Driver)</option>
                </select>
                <input required value={mName} onChange={(e) => setMName(e.target.value)} placeholder="નામ *" className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                <input value={mExtra} onChange={(e) => setMExtra(e.target.value)} placeholder={mType === "crop" ? "વીઘા ભાવ ₹" : mType === "driver" ? "મોબાઇલ નંબર" : "મોડલ / નોંધ"} className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
                <button className="py-2.5 rounded-xl bg-emerald-700 text-white font-bold text-sm">+ ઉમેરો</button>
              </div>
            </form>

            {/* Super Admin Companies Panel */}
            {user.role === "super_admin" && (
              <div className="bg-white rounded-2xl p-6 border border-emerald-200 shadow-sm space-y-4">
                <h2 className="font-bold text-lg text-emerald-900 flex items-center gap-2"><Shield className="w-5 h-5" /> Super Admin — SaaS કંપની મેનેજમેન્ટ</h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await fetch("/api/companies", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ companyName: cName, ownerName: cOwner, phone: cPhone, adminPassword: cPass }),
                    });
                    if (res.ok) {
                      setCName(""); setCOwner(""); setCPhone(""); setCPass("");
                      showMsg("નવી કંપની અને Admin બની ગયા!");
                      loadAll(user);
                    }
                  }}
                  className="grid grid-cols-1 sm:grid-cols-5 gap-3"
                >
                  <input required value={cName} onChange={(e) => setCName(e.target.value)} placeholder="કંપનીનું નામ *" className="px-3 py-2 rounded-xl border text-sm" />
                  <input required value={cOwner} onChange={(e) => setCOwner(e.target.value)} placeholder="માલિકનું નામ *" className="px-3 py-2 rounded-xl border text-sm" />
                  <input required value={cPhone} onChange={(e) => setCPhone(e.target.value)} placeholder="મોબાઇલ *" className="px-3 py-2 rounded-xl border text-sm" />
                  <PasswordInput required value={cPass} onChange={(e) => setCPass(e.target.value)} placeholder="પાસવર્ડ *" inputClassName="w-full px-3 py-2 rounded-xl border text-sm" />
                  <button className="py-2 rounded-xl bg-emerald-800 text-white font-bold text-sm">+ કંપની બનાવો</button>
                </form>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {companies.map((c) => (
                    <div key={String(c.id)} className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm">
                      <div className="font-bold">{String(c.companyName)}</div>
                      <div className="text-xs text-slate-600">{String(c.ownerName)} • {String(c.phone)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* PROFILE / PASSWORD / PIN CHANGE TAB */}
        {tab === "profile" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch("/api/auth/password/change", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ currentPassword: curPass, newPassword: newPass }),
                });
                const d = await res.json();
                showMsg(res.ok ? d.message : d.error);
                if (res.ok) { setCurPass(""); setNewPass(""); }
              }}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3"
            >
              <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2"><KeyRound className="w-5 h-5 text-emerald-700" /> પાસવર્ડ બદલો</h2>
              <PasswordInput required value={curPass} onChange={(e) => setCurPass(e.target.value)} placeholder="જૂનો પાસવર્ડ" inputClassName="w-full px-3 py-2.5 rounded-xl border text-sm" />
              <PasswordInput required value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="નવો પાસવર્ડ" inputClassName="w-full px-3 py-2.5 rounded-xl border text-sm" />
              <button className="w-full py-2.5 rounded-xl bg-emerald-700 text-white font-bold text-sm">પાસવર્ડ અપડેટ કરો</button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch("/api/auth/pin/setup", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ pin: newPin }),
                });
                const d = await res.json();
                showMsg(res.ok ? "નવો 4-Digit PIN સેટ થઈ ગયો!" : d.error);
                if (res.ok) setNewPin("");
              }}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3"
            >
              <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2"><Settings className="w-5 h-5 text-emerald-700" /> 4-Digit PIN બદલો</h2>
              <PasswordInput required maxLength={4} value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))} placeholder="નવો 4-Digit PIN" inputClassName="w-full px-3 py-2.5 rounded-xl border text-center tracking-widest font-bold text-lg" />
              <button className="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm">નવો PIN સેવ કરો</button>
            </form>
          </div>
        )}
      </main>

      {/* Edit Request Modal */}
      {editModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={submitEditRequest} className="bg-white rounded-2xl p-6 max-w-md w-full space-y-4">
            <h3 className="font-bold text-lg">એડિટ રિક્વેસ્ટ મોકલો</h3>
            <p className="text-xs text-slate-500">{editModal.label} — જ્યાં સુધી Admin Approve ન કરે ત્યાં સુધી જૂનો જ ડેટા દેખાશે.</p>
            <input required type="number" value={editNewAmount} onChange={(e) => setEditNewAmount(e.target.value)} placeholder="નવી રકમ ₹" className="w-full px-3 py-2.5 rounded-xl border text-sm" />
            <input required value={editReason} onChange={(e) => setEditReason(e.target.value)} placeholder="સુધારાનું કારણ" className="w-full px-3 py-2.5 rounded-xl border text-sm" />
            <div className="flex gap-2">
              <button type="button" onClick={() => setEditModal(null)} className="flex-1 py-2.5 rounded-xl bg-slate-100 font-bold text-sm">રદ</button>
              <button className="flex-1 py-2.5 rounded-xl bg-amber-500 text-white font-bold text-sm">રિક્વેસ્ટ મોકલો</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
