"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Tractor, LogOut, PlusCircle, Receipt, CalendarCheck, CheckCircle2, XCircle,
  Download, Filter, Users, Settings, MessageCircle, Wifi, WifiOff, RefreshCw,
  Shield, Wrench, PhoneCall, KeyRound, Edit3, Loader2, X, Plus, Trash2
} from "lucide-react";
import { enqueueOfflineItem, getOfflineQueue, syncOfflineQueue } from "@/lib/offlineSync";
import PasswordInput from "@/components/PasswordInput";
import SearchableSelectWithAdd from "@/components/SearchableSelectWithAdd";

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
  assignedMachineName?: string | null;
}

interface MasterData {
  machines: { id: string; name: string; model?: string; numberPlate?: string }[];
  crops: { id: string; name: string; defaultRate: number }[];
  villages: { id: string; name: string; taluka?: string | null }[];
  drivers: { id: string; name: string; phone?: string; assignedMachineId?: string | null; assignedMachine?: { name: string } }[];
  staffUsers: { id: string; name: string; role: string; phone: string }[];
}

export default function ErpAppPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"home" | "work" | "expense" | "bookings" | "ledger" | "approvals" | "reports" | "masters" | "profile">("home");
  const [afStatus, setAfStatus] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [afStaff, setAfStaff] = useState("");
  const [toast, setToast] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [offlineCount, setOfflineCount] = useState(0);

  // View All staff toggle: default UNCHECKED (false) -> sees all; checked (true) -> Only My Data
  const [onlyMine, setOnlyMine] = useState(false);

  // Modals
  const [showWorkModal, setShowWorkModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showMasterModal, setShowMasterModal] = useState(false);

  const [masters, setMasters] = useState<MasterData>({
    machines: [], crops: [], villages: [], drivers: [], staffUsers: [],
  });
  const [customTalukas, setCustomTalukas] = useState<string[]>([]);
  const [masterSubTab, setMasterSubTab] = useState<"machine" | "crop" | "taluka" | "village" | "driver">("machine");

  const [dashboard, setDashboard] = useState<{
    summary: Record<string, number>;
    cashLedgers: Array<{ userId: string; name: string; role: string; collected: number; spent: number; handedOver: number; receivedTransfers: number; cashInHand: number }>;
    machineStats: Array<{ machineId: string; name: string; vigha: number; income: number; diesel: number; liters: number; expense: number; netProfit: number }>;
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
  const [fStaff, setFStaff] = useState("");
  const [fTaluka, setFTaluka] = useState("");
  const [fVillage, setFVillage] = useState("");
  const [fFarmer, setFFarmer] = useState("");
  const [reportPage, setReportPage] = useState(1);

  // Confirm Delete Popup Modal
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    confirmLabel?: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  // Work Entry Form (with Taluka -> Village -> Crop)
  const [wFarmer, setWFarmer] = useState("");
  const [wPhone, setWPhone] = useState("");
  const [wTaluka, setWTaluka] = useState("");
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

  // Booking Form (with Taluka -> Village -> Crop + Edit mode)
  const [bEditId, setBEditId] = useState<string | null>(null);
  const [bFarmer, setBFarmer] = useState("");
  const [bPhone, setBPhone] = useState("");
  const [bTaluka, setBTaluka] = useState("");
  const [bVillage, setBVillage] = useState("");
  const [bCrop, setBCrop] = useState("ઘઉં");
  const [bVigha, setBVigha] = useState("");
  const [bMachine, setBMachine] = useState("");
  const [bStaffId, setBStaffId] = useState("");

  // Booking Filters
  const [bfFarmer, setBfFarmer] = useState("");
  const [bfStaff, setBfStaff] = useState("");
  const [bfTaluka, setBfTaluka] = useState("");
  const [bfVillage, setBfVillage] = useState("");
  const [bfMachine, setBfMachine] = useState("");
  const [bfStatus, setBfStatus] = useState<"pending" | "cancelled" | "completed">("pending");
  const [selectedCompanyId, setSelectedCompanyId] = useState("");

  // Work Tab Filters (Staff & Machine shown only for Admin / ViewAll)
  const [wfFarmer, setWfFarmer] = useState("");
  const [wfVillage, setWfVillage] = useState("");
  const [wfCrop, setWfCrop] = useState("");
  const [wfStatus, setWfStatus] = useState("");
  const [wfStaff, setWfStaff] = useState("");
  const [wfMachine, setWfMachine] = useState("");

  // Expense Tab Filters (Staff & Machine shown only for Admin / ViewAll)
  const [efCategory, setEfCategory] = useState("");
  const [efNote, setEfNote] = useState("");
  const [efStaff, setEfStaff] = useState("");
  const [efMachine, setEfMachine] = useState("");

  // Mark as Paid (Partial / Full) Modal
  const [paidModal, setPaidModal] = useState<{
    id: string;
    farmerName: string;
    totalAmount: number;
    paidAmount: number;
    pendingAmount: number;
  } | null>(null);
  const [paidAddAmount, setPaidAddAmount] = useState("");
  const [paidReceiver, setPaidReceiver] = useState("");

  // Edit Modal (Staff -> Edit Request | Admin -> Direct Update)
  const [editModal, setEditModal] = useState<{
    type: "work" | "expense";
    id: string;
    farmerName?: string;
    village?: string;
    farmerPhone?: string;
    cropName?: string;
    vigha?: string;
    rate?: string;
    paidAmount?: string;
    amount?: string;
    note?: string;
  } | null>(null);
  const [editReason, setEditReason] = useState("");

  // Master Add / Edit Form
  const [mEditId, setMEditId] = useState<string | null>(null);
  const [mType, setMType] = useState<"machine" | "crop" | "taluka" | "village" | "driver">("machine");
  const [mName, setMName] = useState("");
  const [mExtra, setMExtra] = useState("");
  const [mTaluka, setMTaluka] = useState("");

  // User Add Form
  const [uName, setUName] = useState("");
  const [uPhone, setUPhone] = useState("");
  const [uEmail, setUEmail] = useState("");
  const [uPassword, setUPassword] = useState("");
  const [uPin, setUPin] = useState("");
  const [uMachine, setUMachine] = useState("");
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

  const runWithLoader = async (fn: () => Promise<void>) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await fn();
    } finally {
      setSubmitting(false);
    }
  };

  const loadAll = useCallback(async (u: UserSession, onlyMineFlag = onlyMine, companyOverride?: string, bookingStatusOverride?: string) => {
    const activeCompanyId = u.role === "super_admin" ? (companyOverride ?? (selectedCompanyId || u.companyId)) : u.companyId;
    const activeBookingStatus = bookingStatusOverride ?? bfStatus;

    const q = new URLSearchParams();
    if (fFrom) q.set("fromDate", fFrom);
    if (fTo) q.set("toDate", fTo);
    if (fMachine) q.set("machineId", fMachine);
    if (fCrop) q.set("cropName", fCrop);
    if (fStatus) q.set("status", fStatus);
    if (onlyMineFlag) q.set("onlyMine", "true");
    if (u.role === "super_admin" && activeCompanyId) q.set("companyId", activeCompanyId);

    const compParam = u.role === "super_admin" && activeCompanyId ? `companyId=${activeCompanyId}` : "";
    const dashParams = [onlyMineFlag ? "onlyMine=true" : "", compParam].filter(Boolean).join("&");

    const [mRes, dRes, wRes, eRes, bRes, tRes, erRes] = await Promise.all([
      fetch(`/api/masters${compParam ? `?${compParam}` : ""}`),
      fetch(`/api/dashboard${dashParams ? `?${dashParams}` : ""}`),
      fetch(`/api/work-entries?${q.toString()}`),
      fetch(`/api/expenses?${q.toString()}`),
      fetch(`/api/bookings?status=${activeBookingStatus}${compParam ? `&${compParam}` : ""}`),
      fetch(`/api/transfers${compParam ? `?${compParam}` : ""}`),
      fetch(`/api/edit-requests${compParam ? `?${compParam}` : ""}`),
    ]);

    if (mRes.ok) {
      const mData = await mRes.json();
      setMasters(mData);
      if (mData.crops?.length && !wCrop) {
        setWCrop(mData.crops[0].name);
        setWRate(String(mData.crops[0].defaultRate));
      }
      if (mData.machines?.length) {
        const defaultM = u.assignedMachineId || mData.machines[0].id;
        setWMachine((prev) => prev || defaultM);
        setEMachine((prev) => prev || defaultM);
        setBMachine((prev) => prev || defaultM);
      }
    }
    if (dRes.ok) setDashboard(await dRes.json());
    if (wRes.ok) setWorks((await wRes.json()).entries || []);
    if (eRes.ok) setExpenses((await eRes.json()).expenses || []);
    if (bRes.ok) setBookings((await bRes.json()).bookings || []);
    if (tRes.ok) setTransfers((await tRes.json()).transfers || []);
    if (erRes.ok) setEditRequests((await erRes.json()).requests || []);

    if (u.role === "admin" || u.role === "super_admin") {
      const uRes = await fetch(`/api/users${compParam ? `?${compParam}` : ""}`);
      if (uRes.ok) setUsersList((await uRes.json()).users || []);
    }
    if (u.role === "super_admin") {
      const cRes = await fetch("/api/companies");
      if (cRes.ok) {
        const cData = (await cRes.json()).companies || [];
        setCompanies(cData);
        if (!selectedCompanyId && cData.length > 0) {
          setSelectedCompanyId(cData[0].id);
        }
      }
    }
  }, [fFrom, fTo, fMachine, fCrop, fStatus, onlyMine, bfStatus, selectedCompanyId, wCrop]);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    setOfflineCount(getOfflineQueue().length);
    try {
      const savedTalukas = JSON.parse(localStorage.getItem("harvester_custom_talukas") || "[]");
      if (Array.isArray(savedTalukas)) setCustomTalukas(savedTalukas);
    } catch {}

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
      setPaidReceiver(data.user.id);
      if (data.user.assignedMachineId) {
        setWMachine(data.user.assignedMachineId);
        setEMachine(data.user.assignedMachineId);
        setBMachine(data.user.assignedMachineId);
      }
      await loadAll(data.user, false);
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

  // Derived Taluka list (from Villages + custom added)
  const talukaList = Array.from(
    new Set([
      ...masters.villages.map((v) => v.taluka).filter((t): t is string => Boolean(t)),
      ...customTalukas,
    ])
  ).sort();

  const quickAddTaluka = async (name: string) => {
    setCustomTalukas((prev) => {
      const next = Array.from(new Set([...prev, name]));
      try { localStorage.setItem("harvester_custom_talukas", JSON.stringify(next)); } catch {}
      return next;
    });
    showMsg(`તાલુકો "${name}" ઉમેરાયો!`);
    return name;
  };

  const quickAddVillage = async (name: string, taluka?: string) => {
    const res = await fetch("/api/masters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "village", name, taluka: taluka || null }),
    });
    if (res.ok && user) {
      await loadAll(user);
      showMsg(`ગામ "${name}" ઉમેરાયું!`);
    }
    return name;
  };

  const quickAddCrop = async (name: string) => {
    const res = await fetch("/api/masters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "crop", name, defaultRate: 1000 }),
    });
    if (res.ok && user) {
      await loadAll(user);
      showMsg(`પાક "${name}" ઉમેરાયો!`);
    }
    return name;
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
        setShowWorkModal(false);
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
          farmer: wFarmer, phone: wPhone, crop: wCrop,
          vigha: Number(wVigha), rate: Number(wRate),
          total, paid, pending: Math.max(0, total - paid),
        });
        setWFarmer(""); setWPhone(""); setWVigha(""); setWPaid(""); setWBookingId("");
        setShowWorkModal(false);
        showMsg("નવી કામની એન્ટ્રી સફળતાપૂર્વક સેવ થઈ ગઈ!");
        if (user) loadAll(user);
      } else {
        showMsg((await res.json()).error || "ભૂલ આવી.");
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
        setShowExpenseModal(false);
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
        setShowExpenseModal(false);
        showMsg("ખર્ચ એન્ટ્રી સફળતાપૂર્વક સેવ થઈ ગઈ!");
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
        setTAmount(""); setTNote(""); setShowTransferModal(false);
        showMsg("રોકડ જમા રિક્વેસ્ટ મોકલી! સામેવાળા Approve કરશે એટલે Confirm થશે.");
        if (user) loadAll(user);
      } else {
        showMsg((await res.json()).error || "ભૂલ આવી.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handlePartialPaidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paidModal || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/work-entries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: paidModal.id,
          addPaymentAmount: Number(paidAddAmount),
          receivedByUserId: paidReceiver || user?.id,
        }),
      });
      if (res.ok) {
        setPaidModal(null);
        setPaidAddAmount("");
        showMsg("પેમેન્ટ સફળતાપૂર્વક જમા થઈ ગયું!");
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

  const submitEditOrDirectSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModal || submitting) return;
    setSubmitting(true);
    try {
      const isAdminUser = user?.role === "admin" || user?.role === "super_admin";

      if (isAdminUser) {
        // Admin / Super Admin updates directly
        const endpoint = editModal.type === "work" ? "/api/work-entries" : "/api/expenses";
        const body =
          editModal.type === "work"
            ? {
                id: editModal.id,
                vigha: Number(editModal.vigha),
                rate: Number(editModal.rate),
                paidAmount: Number(editModal.paidAmount),
                notes: editModal.note,
              }
            : {
                id: editModal.id,
                amount: Number(editModal.amount),
                note: editModal.note,
              };
        const res = await fetch(endpoint, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (res.ok) {
          setEditModal(null); setEditReason("");
          showMsg("એન્ટ્રી સફળતાપૂર્વક અપડેટ થઈ ગઈ!");
          if (user) loadAll(user);
        }
        return;
      }

      // Staff submits Edit Request for Admin Approval
      const proposedChanges =
        editModal.type === "work"
          ? {
              farmerName: editModal.farmerName,
              village: editModal.village,
              farmerPhone: editModal.farmerPhone,
              cropName: editModal.cropName,
              vigha: Number(editModal.vigha),
              rate: Number(editModal.rate),
              paidAmount: Number(editModal.paidAmount),
              notes: editModal.note,
            }
          : {
              amount: Number(editModal.amount),
              note: editModal.note,
            };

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
        setEditModal(null); setEditReason("");
        showMsg("એડિટ રિક્વેસ્ટ Admin ને સફળતાપૂર્વક મોકલી દેવાઈ છે!");
        if (user) loadAll(user);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const deleteEntry = (type: "work" | "expense", id: string) => {
    setConfirmModal({
      title: "એન્ટ્રી ડિલીટ કરો",
      message: "શું તમે ખરેખર આ એન્ટ્રી કાયમી ડિલીટ (Trash) કરવા માંગો છો?",
      onConfirm: () =>
        runWithLoader(async () => {
          const endpoint = type === "work" ? `/api/work-entries?id=${id}` : `/api/expenses?id=${id}`;
          const res = await fetch(endpoint, { method: "DELETE" });
          if (res.ok) {
            showMsg("એન્ટ્રી ડિલીટ થઈ ગઈ!");
            if (user) await loadAll(user);
          } else {
            showMsg((await res.json()).error || "ડિલીટ કરવામાં ભૂલ.");
          }
        }),
    });
  };

  const cancelBooking = (id: string) => {
    setConfirmModal({
      title: "બુકિંગ રદ (Cancel) કરો",
      message: "શું તમે આ બુકિંગ રદ (Cancel) કરવા માંગો છો?",
      confirmLabel: "હા, Cancel કરો",
      onConfirm: () =>
        runWithLoader(async () => {
          const res = await fetch("/api/bookings", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, status: "cancelled" }),
          });
          if (res.ok) {
            showMsg("બુકિંગ રદ (Cancelled) થઈ ગયું!");
            if (user) await loadAll(user);
          }
        }),
    });
  };

  const deleteBooking = (id: string) => {
    setConfirmModal({
      title: "બુકિંગ ડિલીટ કરો",
      message: "શું તમે ખરેખર આ બુકિંગ ડિલીટ કરવા માંગો છો?",
      onConfirm: () =>
        runWithLoader(async () => {
          const res = await fetch(`/api/bookings?id=${id}`, { method: "DELETE" });
          if (res.ok) {
            showMsg("બુકિંગ ડિલીટ થઈ ગયું!");
            if (user) await loadAll(user);
          }
        }),
    });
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

  const wVillageOptions = masters.villages
    .filter((v) => !wTaluka || !v.taluka || v.taluka === wTaluka)
    .map((v) => ({ value: v.name, label: v.name, subLabel: v.taluka || undefined }));

  const bVillageOptions = masters.villages
    .filter((v) => !bTaluka || !v.taluka || v.taluka === bTaluka)
    .map((v) => ({ value: v.name, label: v.name, subLabel: v.taluka || undefined }));

  return (
    <div className="min-h-screen bg-slate-100 pb-20">
      {/* Top Bar */}
      <header className="bg-emerald-900 text-white sticky top-0 z-40 shadow">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Tractor className="w-7 h-7 text-amber-400 shrink-0" />
            <div>
              <div className="font-bold text-base leading-tight">{user.companyName}</div>
              <div className="text-[11px] text-emerald-200 flex flex-wrap items-center gap-1.5">
                <span>{user.name} • {user.role === "super_admin" ? "Super Admin" : user.role === "admin" ? "Admin" : user.canViewAll ? "Staff (View All)" : "Staff"}</span>
                {user.assignedMachineName && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold">
                    🚜 {user.assignedMachineName}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {user.role === "super_admin" && companies.length > 0 && (
              <select
                value={selectedCompanyId}
                onChange={(e) => {
                  const cid = e.target.value;
                  setSelectedCompanyId(cid);
                  runWithLoader(async () => {
                    await loadAll(user, onlyMine, cid);
                  });
                }}
                className="px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-bold border border-amber-400 outline-none max-w-[190px]"
                title="કંપની પસંદ કરો"
              >
                {companies.map((c) => (
                  <option key={String(c.id)} value={String(c.id)} className="text-slate-900 bg-white">
                    🏢 {String(c.companyName)}
                  </option>
                ))}
              </select>
            )}
            {(user.canViewAll || isAdmin) && (
              <label className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-800 border border-emerald-600 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyMine}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setOnlyMine(checked);
                    loadAll(user, checked);
                  }}
                />
                ફક્ત મારો ડેટા
              </label>
            )}
            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${isOnline ? "bg-emerald-700 text-emerald-100" : "bg-red-600 text-white"}`}>
              {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              {isOnline ? "ઓનલાઇન" : "ઓફલાઇન"}
            </span>
            {offlineCount > 0 && (
              <button
                onClick={async () => { const r = await syncOfflineQueue(); setOfflineCount(r.remaining); loadAll(user); }}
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
          <div className="max-w-7xl mx-auto px-4 flex gap-1 py-1.5 text-xs sm:text-sm font-bold whitespace-nowrap items-center">
            {[
              { id: "home", label: "ડેશબોર્ડ" },
              { id: "bookings", label: `બુકિંગ (${bookings.length})` },
              { id: "work", label: `કામની એન્ટ્રી (${works.length})` },
              { id: "expense", label: `ખર્ચ (${expenses.length})` },
              { id: "ledger", label: "રોકડ ખાતું" },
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

      {/* Mobile Only-Mine Checkbox */}
      {(user.canViewAll || isAdmin) && (
        <div className="sm:hidden bg-emerald-50 border-b border-emerald-200 px-4 py-2 flex items-center justify-between text-xs font-bold text-emerald-900">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyMine}
              onChange={(e) => {
                const checked = e.target.checked;
                setOnlyMine(checked);
                loadAll(user, checked);
              }}
            />
            ફક્ત મારો ડેટા (Only My Data)
          </label>
          <span>{onlyMine ? "મારો ડેટા" : "બધો ડેટા"}</span>
        </div>
      )}

      {/* Top-Right Toast */}
      {toast && (
        <div className="fixed top-5 right-5 z-[100] bg-emerald-800 text-white px-5 py-3.5 rounded-xl shadow-2xl font-bold text-sm border-2 border-amber-400 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-amber-300 shrink-0" />
          <span>{toast}</span>
          <button onClick={() => setToast("")} className="text-emerald-200 hover:text-white"><X className="w-4 h-4" /></button>
        </div>
      )}

      {submitting && (
        <div className="fixed inset-0 z-[150] bg-slate-900/35 backdrop-blur-[1px] flex items-center justify-center">
          <div className="bg-white px-6 py-4 rounded-2xl shadow-2xl border border-emerald-200 flex items-center gap-3 text-sm font-bold text-emerald-950">
            <Loader2 className="w-6 h-6 animate-spin text-emerald-700" />
            <span>પ્રોસેસ થઈ રહ્યું છે...</span>
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* HOME TAB */}
        {tab === "home" && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <button onClick={() => { setTab("bookings"); setShowBookingModal(true); }} className="bg-amber-500 hover:bg-amber-600 text-white p-6 rounded-2xl shadow-md flex items-center gap-4 text-left transition">
                <CalendarCheck className="w-10 h-10 shrink-0" />
                <div>
                  <div className="text-xl font-extrabold">૧. નવું બુકિંગ</div>
                  <div className="text-xs text-amber-100 mt-0.5">આજના ગામ અને ખેડૂત ({bookings.length} બાકી)</div>
                </div>
              </button>
              <button onClick={() => { setTab("work"); setWMachine(user.assignedMachineId || masters.machines[0]?.id || ""); setShowWorkModal(true); }} className="bg-emerald-700 hover:bg-emerald-800 text-white p-6 rounded-2xl shadow-md flex items-center gap-4 text-left transition">
                <PlusCircle className="w-10 h-10 shrink-0" />
                <div>
                  <div className="text-xl font-extrabold">૨. નવી આવક / કામ</div>
                  <div className="text-xs text-emerald-100 mt-0.5">વીઘા × ભાવ અને WhatsApp બિલ</div>
                </div>
              </button>
              <button onClick={() => { setTab("expense"); setEMachine(user.assignedMachineId || masters.machines[0]?.id || ""); setShowExpenseModal(true); }} className="bg-slate-800 hover:bg-slate-900 text-white p-6 rounded-2xl shadow-md flex items-center gap-4 text-left transition">
                <Receipt className="w-10 h-10 shrink-0" />
                <div>
                  <div className="text-xl font-extrabold">૩. ખર્ચ / ડીઝલ</div>
                  <div className="text-xs text-slate-300 mt-0.5">ડીઝલ, ડ્રાઈવર ઉપાડ, રિપેરિંગ</div>
                </div>
              </button>
            </div>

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

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h2 className="font-bold text-lg text-slate-900">કોની પાસે કેટલી રોકડ પડી છે? (Live Cash Ledger)</h2>
                <button
                  onClick={() => setShowTransferModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold shadow"
                >
                  <Plus className="w-4 h-4" /> રોકડ જમા / ટ્રાન્સફર કરો
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {dashboard?.cashLedgers.map((l) => (
                  <div key={l.userId} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div>
                      <div className="font-bold text-slate-900 text-sm">{l.name}</div>
                      <div className="text-xs text-slate-500">મળ્યા: ₹{l.collected} | ખર્ચ: ₹{l.spent} | જમા: ₹{l.handedOver}</div>
                    </div>
                    <div className="text-base font-extrabold text-emerald-700">₹{l.cashInHand.toLocaleString()}</div>
                  </div>
                ))}
              </div>
            </div>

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

        {/* WORK ENTRIES FULL-PAGE LIST TAB */}
        {tab === "work" && (() => {
          const filteredWorks = works.filter((w) => {
            if (wfFarmer && !String(w.farmerName).toLowerCase().includes(wfFarmer.trim().toLowerCase())) return false;
            if (wfVillage && String(w.village) !== wfVillage) return false;
            if (wfCrop && String(w.cropName) !== wfCrop) return false;
            if (wfStatus === "pending" && Number(w.pendingAmount) <= 0) return false;
            if (wfStatus === "paid" && Number(w.pendingAmount) > 0) return false;
            if (wfStaff && String((w.createdBy as { id?: string })?.id || "") !== wfStaff) return false;
            if (wfMachine && String((w.machine as { id?: string })?.id || "") !== wfMachine) return false;
            return true;
          });

          return (
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-extrabold text-xl text-slate-900">કામ અને આવકની યાદી ({filteredWorks.length})</h2>
                <p className="text-xs text-slate-500">કોણે એન્ટ્રી કરી તે સહિત સંપૂર્ણ વિગત.</p>
              </div>
              <button
                onClick={() => {
                  setWMachine(user.assignedMachineId || masters.machines[0]?.id || "");
                  setWReceivedBy(user.id);
                  setShowWorkModal(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow"
              >
                <Plus className="w-4 h-4" /> નવી કામની એન્ટ્રી ઉમેરો
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              <input value={wfFarmer} onChange={(e) => setWfFarmer(e.target.value)} placeholder="ખેડૂતનું નામ..." className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <select value={wfVillage} onChange={(e) => setWfVillage(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધા ગામ</option>
                {masters.villages.map((v) => <option key={v.id} value={v.name}>{v.name}</option>)}
              </select>
              <select value={wfCrop} onChange={(e) => setWfCrop(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધા પાક</option>
                {masters.crops.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
              <select value={wfStatus} onChange={(e) => setWfStatus(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધા પેમેન્ટ</option>
                <option value="pending">બાકી (Pending)</option>
                <option value="paid">મળેલ (Paid)</option>
              </select>
              {(isAdmin || user.canViewAll) && (
                <>
                  <select value={wfStaff} onChange={(e) => setWfStaff(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                    <option value="">બધા સ્ટાફ</option>
                    {masters.staffUsers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                  <select value={wfMachine} onChange={(e) => setWfMachine(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                    <option value="">બધા મશીન</option>
                    {masters.machines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </>
              )}
            </div>

            {lastWorkBill && (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
                <div className="text-sm text-emerald-900">
                  <strong>{lastWorkBill.farmer}</strong> — કુલ ₹{lastWorkBill.total} (બાકી ₹{lastWorkBill.pending})
                </div>
                <button type="button" onClick={() => sendWhatsAppBill(lastWorkBill)} className="px-3 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0">
                  <MessageCircle className="w-4 h-4" /> WhatsApp બિલ મોકલો
                </button>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="p-3">તારીખ / એન્ટ્રી કરનાર</th>
                    <th className="p-3">ખેડૂત / ગામ</th>
                    <th className="p-3">પાક / મશીન</th>
                    <th className="p-3">વીઘા × ભાવ</th>
                    <th className="p-3">કુલ / મળ્યા / બાકી</th>
                    <th className="p-3">એક્શન</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredWorks.map((w) => (
                    <tr key={String(w.id)} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="p-3 whitespace-nowrap">
                        <div>{String(w.date).slice(0, 10)}</div>
                        <div className="text-[11px] text-slate-500">👤 {(w.createdBy as { name?: string })?.name || "-"}</div>
                      </td>
                      <td className="p-3">
                        <div className="font-bold text-slate-900">{String(w.farmerName)}</div>
                        <div className="text-xs text-slate-500">{String(w.village)} {w.farmerPhone ? `• ${w.farmerPhone}` : ""}</div>
                      </td>
                      <td className="p-3">{String(w.cropName)} • {(w.machine as { name?: string })?.name || "-"}</td>
                      <td className="p-3">{String(w.vigha)} × ₹{String(w.rate)}</td>
                      <td className="p-3">
                        <span className="font-bold">₹{String(w.totalAmount)}</span> |{" "}
                        <span className="text-emerald-700">₹{String(w.paidAmount)}</span> |{" "}
                        <span className="text-red-600 font-bold">બાકી ₹{String(w.pendingAmount)}</span>
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {Number(w.pendingAmount) > 0 && (
                            <button
                              onClick={() => {
                                setPaidModal({
                                  id: String(w.id),
                                  farmerName: String(w.farmerName),
                                  totalAmount: Number(w.totalAmount),
                                  paidAmount: Number(w.paidAmount),
                                  pendingAmount: Number(w.pendingAmount),
                                });
                                setPaidAddAmount(String(w.pendingAmount));
                                setPaidReceiver(user.id);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
                            >
                              Mark as Paid
                            </button>
                          )}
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
                            className="p-2 rounded-lg bg-green-100 text-green-700 hover:bg-green-200"
                            title="WhatsApp બિલ"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setEditModal({
                              type: "work",
                              id: String(w.id),
                              farmerName: String(w.farmerName),
                              village: String(w.village),
                              farmerPhone: String(w.farmerPhone || ""),
                              cropName: String(w.cropName),
                              vigha: String(w.vigha),
                              rate: String(w.rate),
                              paidAmount: String(w.paidAmount),
                              note: String(w.notes || ""),
                            })}
                            className="p-2 rounded-lg bg-amber-100 text-amber-800 hover:bg-amber-200"
                            title={isAdmin ? "એડિટ કરો" : "Edit Request"}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => deleteEntry("work", String(w.id))}
                              className="p-2 rounded-lg bg-red-100 text-red-700 hover:bg-red-200"
                              title="ડિલીટ (Trash)"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          );
        })()}

        {/* EXPENSE FULL-PAGE LIST TAB */}
        {tab === "expense" && (() => {
          const filteredExpenses = expenses.filter((ex) => {
            if (efCategory && String(ex.categoryType) !== efCategory) return false;
            if (efNote) {
              const txt = `${ex.pumpName || ""} ${ex.note || ""} ${(ex.driver as { name?: string })?.name || ""}`.toLowerCase();
              if (!txt.includes(efNote.trim().toLowerCase())) return false;
            }
            if (efStaff && String((ex.paidBy as { id?: string })?.id || "") !== efStaff) return false;
            if (efMachine && String((ex.machine as { id?: string })?.id || "") !== efMachine) return false;
            return true;
          });

          return (
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-extrabold text-xl text-slate-900">ખર્ચ અને ડીઝલની યાદી ({filteredExpenses.length})</h2>
              <button
                onClick={() => {
                  setEMachine(user.assignedMachineId || masters.machines[0]?.id || "");
                  setShowExpenseModal(true);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-sm shadow"
              >
                <Plus className="w-4 h-4" /> નવો ખર્ચ ઉમેરો
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <select value={efCategory} onChange={(e) => setEfCategory(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધી કેટેગરી</option>
                <option value="diesel">ડીઝલ</option>
                <option value="food">ખાવા-પીવાનું</option>
                <option value="driver_advance">ડ્રાઈવર ઉપાડ</option>
                <option value="spare_parts">સ્પેર પાર્ટ્સ/રિપેર</option>
              </select>
              <input value={efNote} onChange={(e) => setEfNote(e.target.value)} placeholder="પંપ / ડ્રાઈવર / નોંધ..." className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              {(isAdmin || user.canViewAll) && (
                <>
                  <select value={efStaff} onChange={(e) => setEfStaff(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                    <option value="">બધા સ્ટાફ</option>
                    {masters.staffUsers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                  <select value={efMachine} onChange={(e) => setEfMachine(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                    <option value="">બધા મશીન</option>
                    {masters.machines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="p-3">તારીખ / એન્ટ્રી કરનાર</th>
                    <th className="p-3">કેટેગરી</th>
                    <th className="p-3">મશીન</th>
                    <th className="p-3">રકમ</th>
                    <th className="p-3">વિગત / પંપ / ડ્રાઈવર</th>
                    <th className="p-3">એક્શન</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExpenses.map((ex) => (
                    <tr key={String(ex.id)} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="p-3 whitespace-nowrap">
                        <div>{String(ex.date).slice(0, 10)}</div>
                        <div className="text-[11px] text-slate-500">👤 {(ex.paidBy as { name?: string })?.name || "-"}</div>
                      </td>
                      <td className="p-3 font-bold">{String(ex.categoryLabel)}</td>
                      <td className="p-3">{(ex.machine as { name?: string })?.name || "-"}</td>
                      <td className="p-3 font-extrabold text-amber-700">₹{String(ex.amount)}</td>
                      <td className="p-3 text-xs text-slate-600">
                        {ex.pumpName ? `${ex.pumpName} ` : ""}{ex.liters ? `(${ex.liters} L) ` : ""}{(ex.driver as { name?: string })?.name || ""} {String(ex.note || "")}
                      </td>
                      <td className="p-3">
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => setEditModal({
                              type: "expense",
                              id: String(ex.id),
                              amount: String(ex.amount),
                              note: String(ex.note || ""),
                            })}
                            className="p-2 rounded-lg bg-amber-100 text-amber-800 hover:bg-amber-200"
                            title={isAdmin ? "એડિટ કરો" : "Edit Request"}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => deleteEntry("expense", String(ex.id))}
                              className="p-2 rounded-lg bg-red-100 text-red-700 hover:bg-red-200"
                              title="ડિલીટ (Trash)"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          );
        })()}

        {/* BOOKINGS FULL-PAGE LIST TAB */}
        {tab === "bookings" && (() => {
          const filteredBookings = bookings.filter((b) => {
            if (bfFarmer && !String(b.farmerName).toLowerCase().includes(bfFarmer.trim().toLowerCase())) return false;
            if (bfStaff && String((b.assignedStaff as { id?: string })?.id || "") !== bfStaff) return false;
            if (bfTaluka) {
              const vObj = masters.villages.find((v) => v.name === String(b.village));
              if (!vObj || vObj.taluka !== bfTaluka) return false;
            }
            if (bfVillage && String(b.village) !== bfVillage) return false;
            if (bfMachine && String((b.assignedMachine as { id?: string })?.id || "") !== bfMachine) return false;
            return true;
          });

          return (
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-extrabold text-xl text-slate-900">
                {bfStatus === "cancelled" ? "રદ કરેલ (Cancelled)" : bfStatus === "completed" ? "પૂર્ણ થયેલ" : "આજના પેન્ડિંગ"} બુકિંગ ({filteredBookings.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const headers = ["Date", "Staff", "Farmer", "Village", "Crop", "Vigha", "Machine", "Mobile", "Status"];
                    const rows = filteredBookings.map((b) => [
                      String(b.scheduledDate || b.createdAt).slice(0, 10),
                      String((b.assignedStaff as { name?: string })?.name || ""),
                      String(b.farmerName || ""),
                      String(b.village || ""),
                      String(b.cropName || ""),
                      String(b.approxVigha || ""),
                      String((b.assignedMachine as { name?: string })?.name || ""),
                      String(b.phone || ""),
                      String(b.status || bfStatus),
                    ]);
                    const csv = [headers, ...rows].map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
                    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `Bookings_${bfStatus}.csv`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow"
                >
                  <Download className="w-4 h-4" /> CSV ડાઉનલોડ
                </button>
                <button
                  onClick={() => {
                    setBEditId(null); setBFarmer(""); setBPhone(""); setBTaluka(""); setBVillage(""); setBVigha("");
                    setBStaffId(user.id);
                    setBMachine(user.assignedMachineId || masters.machines[0]?.id || "");
                    setShowBookingModal(true);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm shadow"
                >
                  <Plus className="w-4 h-4" /> નવું બુકિંગ ઉમેરો
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
              <input value={bfFarmer} onChange={(e) => setBfFarmer(e.target.value)} placeholder="ખેડૂતનું નામ..." className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <select value={bfStaff} onChange={(e) => setBfStaff(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધા સ્ટાફ</option>
                {masters.staffUsers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select value={bfTaluka} onChange={(e) => { setBfTaluka(e.target.value); setBfVillage(""); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધા તાલુકા</option>
                {talukaList.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <select value={bfVillage} onChange={(e) => setBfVillage(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધા ગામ</option>
                {masters.villages.filter((v) => !bfTaluka || v.taluka === bfTaluka).map((v) => <option key={v.id} value={v.name}>{v.name}</option>)}
              </select>
              <select value={bfMachine} onChange={(e) => setBfMachine(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધા મશીન</option>
                {masters.machines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
              <select
                value={bfStatus}
                onChange={(e) => {
                  const st = e.target.value as "pending" | "cancelled" | "completed";
                  setBfStatus(st);
                  runWithLoader(async () => {
                    await loadAll(user, onlyMine, undefined, st);
                  });
                }}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold"
              >
                <option value="pending">પેન્ડિંગ (Pending)</option>
                <option value="cancelled">રદ કરેલ (Cancelled)</option>
                <option value="completed">પૂર્ણ (Completed)</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="p-3">તારીખ & સ્ટાફ</th>
                    <th className="p-3">ખેડૂત & ગામ</th>
                    <th className="p-3">પાક / વીઘા</th>
                    <th className="p-3">મશીન</th>
                    <th className="p-3">મોબાઇલ</th>
                    <th className="p-3">એક્શન</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBookings.map((b) => (
                    <tr key={String(b.id)} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="p-3 whitespace-nowrap">
                        <div className="font-semibold">{String(b.scheduledDate || b.createdAt).slice(0, 10)}</div>
                        <div className="text-xs text-slate-500">👤 {(b.assignedStaff as { name?: string })?.name || "-"}</div>
                      </td>
                      <td className="p-3">
                        <div className="font-bold text-slate-900">{String(b.farmerName)}</div>
                        <div className="text-xs text-slate-500">{String(b.village)}</div>
                      </td>
                      <td className="p-3">{String(b.cropName || "ઘઉં")} • {String(b.approxVigha || "-")} વીઘા</td>
                      <td className="p-3">{(b.assignedMachine as { name?: string })?.name || "-"}</td>
                      <td className="p-3 font-bold text-emerald-700">📞 {String(b.phone)}</td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-1.5">
                          <a href={`tel:${b.phone}`} className="px-2.5 py-1.5 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1">
                            <PhoneCall className="w-3.5 h-3.5" /> કોલ
                          </a>
                          <button
                            onClick={() => {
                              setWFarmer(String(b.farmerName)); setWPhone(String(b.phone));
                              setWVillage(String(b.village)); setWCrop(String(b.cropName || "ઘઉં"));
                              setWBookingId(String(b.id)); setShowWorkModal(true);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
                          >
                            કામ પૂરું / એન્ટ્રી
                          </button>
                          <button
                            onClick={() => {
                              setBEditId(String(b.id));
                              setBFarmer(String(b.farmerName));
                              setBPhone(String(b.phone));
                              setBVillage(String(b.village));
                              setBCrop(String(b.cropName || "ઘઉં"));
                              setBVigha(b.approxVigha ? String(b.approxVigha) : "");
                              setBStaffId(String((b.assignedStaff as { id?: string })?.id || user.id));
                              setBMachine(String((b.assignedMachine as { id?: string })?.id || user.assignedMachineId || ""));
                              setShowBookingModal(true);
                            }}
                            className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800"
                            title="બુકિંગ એડિટ કરો"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => cancelBooking(String(b.id))}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => deleteBooking(String(b.id))}
                            className="p-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700"
                            title="બુકિંગ ડિલીટ કરો"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          );
        })()}

        {/* CASH LEDGER TAB */}
        {tab === "ledger" && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-extrabold text-xl text-slate-900">રોકડ ખાતું — કોની પાસે કેટલી રોકડ પડી છે?</h2>
                  <p className="text-xs text-slate-500">મળેલી આવક − ખર્ચ − જમા કરાવેલ રોકડ = હાથ પર રોકડ</p>
                </div>
                <button
                  onClick={() => setShowTransferModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold shadow"
                >
                  <Plus className="w-4 h-4" /> રોકડ જમા / ટ્રાન્સફર કરો
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {dashboard?.cashLedgers.map((l) => (
                  <div key={l.userId} className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div>
                      <div className="font-bold text-slate-900 text-sm">{l.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">મળ્યા: ₹{l.collected} | ખર્ચ: ₹{l.spent} | જમા: ₹{l.handedOver}</div>
                    </div>
                    <div className="text-lg font-extrabold text-emerald-700">₹{l.cashInHand.toLocaleString()}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* APPROVALS TAB */}
        {tab === "approvals" && (() => {
          const filteredTransfers = transfers.filter((t) => {
            if (afStatus !== "all" && String(t.status) !== afStatus) return false;
            if (afStaff) {
              const fromId = (t.fromUser as { id?: string })?.id || "";
              const toId = (t.toUser as { id?: string })?.id || "";
              if (fromId !== afStaff && toId !== afStaff) return false;
            }
            return true;
          });
          const filteredEdits = editRequests.filter((r) => {
            if (afStatus !== "all" && String(r.status) !== afStatus) return false;
            if (afStaff && String((r.requestedBy as { id?: string })?.id || "") !== afStaff) return false;
            return true;
          });

          return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div className="font-extrabold text-base text-slate-900">એપ્રૂવલ ફિલ્ટર્સ</div>
              <div className="flex flex-wrap gap-2.5">
                <select value={afStatus} onChange={(e) => setAfStatus(e.target.value as typeof afStatus)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold">
                  <option value="all">બધા સ્ટેટસ (All)</option>
                  <option value="pending">બાકી (Pending)</option>
                  <option value="approved">મંજૂર (Approved)</option>
                  <option value="rejected">રદ (Rejected)</option>
                </select>
                {(isAdmin || user.canViewAll) && (
                  <select value={afStaff} onChange={(e) => setAfStaff(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                    <option value="">બધા સ્ટાફ</option>
                    {masters.staffUsers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
              <h2 className="font-bold text-lg text-slate-900">રોકડ જમા એપ્રૂવલ ({filteredTransfers.length})</h2>
              {filteredTransfers.map((t) => {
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
                        <button onClick={() => approveTransfer(String(t.id), "approved")} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Approve</button>
                        <button onClick={() => approveTransfer(String(t.id), "rejected")} className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1"><XCircle className="w-3.5 h-3.5" /> Reject</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3">
              <h2 className="font-bold text-lg text-slate-900">એન્ટ્રી એડિટ રિક્વેસ્ટ ({filteredEdits.length})</h2>
              {filteredEdits.map((r) => {
                const reqU = r.requestedBy as { name: string };
                let parsed: Record<string, unknown> = {};
                try { parsed = JSON.parse(String(r.proposedChangesJson || "{}")); } catch {}
                const labels: Record<string, string> = {
                  farmerName: "ખેડૂત",
                  village: "ગામ",
                  farmerPhone: "મોબાઇલ",
                  cropName: "પાક",
                  vigha: "વીઘા",
                  rate: "ભાવ ₹",
                  paidAmount: "મળેલ ₹",
                  amount: "રકમ ₹",
                  notes: "નોંધ",
                  note: "નોંધ",
                };
                return (
                  <div key={String(r.id)} className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">{reqU.name}</span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
                          {r.entryType === "work" ? "કામની એન્ટ્રી" : "ખર્ચ એન્ટ્રી"}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          r.status === "approved" ? "bg-emerald-100 text-emerald-800" : r.status === "rejected" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"
                        }`}>
                          {r.status === "approved" ? "મંજૂર (Approved)" : r.status === "rejected" ? "રદ (Rejected)" : "બાકી (Pending)"}
                        </span>
                      </div>
                      <div className="text-xs text-slate-700 font-semibold">કારણ: {String(r.reason)}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {Object.entries(parsed).map(([k, v]) =>
                          v !== undefined && v !== "" ? (
                            <span key={k} className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-medium">
                              {labels[k] || k}: <strong>{String(v)}</strong>
                            </span>
                          ) : null
                        )}
                      </div>
                    </div>
                    {isAdmin && r.status === "pending" && (
                      <div className="flex gap-1.5 shrink-0">
                        <button onClick={() => approveEditReq(String(r.id), "approved")} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">Approve</button>
                        <button onClick={() => approveEditReq(String(r.id), "rejected")} className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold">Reject</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          </div>
          );
        })()}

        {/* REPORTS & BANK-STATEMENT FILTERS TAB */}
        {tab === "reports" && (() => {
          const filteredReports = works.filter((w) => {
            if (fStaff && String((w.createdBy as { id?: string })?.id || "") !== fStaff && String((w.receivedBy as { id?: string })?.id || "") !== fStaff) return false;
            if (fTaluka) {
              const vObj = masters.villages.find((v) => v.name === String(w.village));
              if (!vObj || vObj.taluka !== fTaluka) return false;
            }
            if (fVillage && String(w.village) !== fVillage) return false;
            if (fFarmer && !String(w.farmerName).toLowerCase().includes(fFarmer.trim().toLowerCase())) return false;
            return true;
          });
          const PAGE_SIZE = 20;
          const totalPages = Math.max(1, Math.ceil(filteredReports.length / PAGE_SIZE));
          const safePage = Math.min(reportPage, totalPages);
          const pagedWorks = filteredReports.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

          return (
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-extrabold text-xl text-slate-900 flex items-center gap-2">
                <Filter className="w-5 h-5 text-emerald-700" /> બેંક સ્ટેટમેન્ટ ફિલ્ટર્સ & Excel એક્સપોર્ટ ({filteredReports.length})
              </h2>
              <a
                href={`/api/reports/export?fromDate=${fFrom}&toDate=${fTo}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-bold hover:bg-emerald-800"
              >
                <Download className="w-4 h-4" /> Excel ડાઉનલોડ (.xlsx)
              </a>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
              <input value={fFarmer} onChange={(e) => { setFFarmer(e.target.value); setReportPage(1); }} placeholder="ખેડૂતનું નામ શોધો..." className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <select value={fStaff} onChange={(e) => { setFStaff(e.target.value); setReportPage(1); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધા સ્ટાફ</option>
                {masters.staffUsers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <select value={fTaluka} onChange={(e) => { setFTaluka(e.target.value); setFVillage(""); setReportPage(1); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધા તાલુકા</option>
                {talukaList.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <select value={fVillage} onChange={(e) => { setFVillage(e.target.value); setReportPage(1); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધા ગામ</option>
                {masters.villages.filter((v) => !fTaluka || v.taluka === fTaluka).map((v) => <option key={v.id} value={v.name}>{v.name}</option>)}
              </select>
              <select value={fMachine} onChange={(e) => { setFMachine(e.target.value); setReportPage(1); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધા મશીન</option>
                {masters.machines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
              <select value={fCrop} onChange={(e) => { setFCrop(e.target.value); setReportPage(1); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધા પાક</option>
                {masters.crops.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
              <select value={fStatus} onChange={(e) => { setFStatus(e.target.value); setReportPage(1); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધા પેમેન્ટ</option>
                <option value="pending">ફક્ત બાકી (Pending)</option>
                <option value="paid">ફક્ત મળેલ (Paid)</option>
              </select>
              <input type="date" value={fFrom} onChange={(e) => { setFFrom(e.target.value); setReportPage(1); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <input type="date" value={fTo} onChange={(e) => { setFTo(e.target.value); setReportPage(1); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <button
                type="button"
                onClick={() => { setFFarmer(""); setFStaff(""); setFTaluka(""); setFVillage(""); setFMachine(""); setFCrop(""); setFStatus(""); setFFrom(""); setFTo(""); setReportPage(1); }}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                ફિલ્ટર ક્લિયર કરો
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="p-3">તારીખ / સ્ટાફ</th>
                    <th className="p-3">ખેડૂત / ગામ</th>
                    <th className="p-3">પાક / મશીન</th>
                    <th className="p-3">વીઘા × ભાવ</th>
                    <th className="p-3">કુલ / બાકી</th>
                    <th className="p-3">એક્શન</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedWorks.map((w) => (
                    <tr key={String(w.id)} className="border-t border-slate-100">
                      <td className="p-3">
                        <div>{String(w.date).slice(0, 10)}</div>
                        <div className="text-[11px] text-slate-500">👤 {(w.createdBy as { name?: string })?.name || "-"}</div>
                      </td>
                      <td className="p-3 font-bold">{String(w.farmerName)} <span className="font-normal text-slate-500">({String(w.village)})</span></td>
                      <td className="p-3">{String(w.cropName)} • {(w.machine as { name?: string })?.name || "-"}</td>
                      <td className="p-3">{String(w.vigha)} × ₹{String(w.rate)}</td>
                      <td className="p-3">₹{String(w.totalAmount)} / <span className="text-red-600 font-bold">₹{String(w.pendingAmount)}</span></td>
                      <td className="p-3">
                        <div className="flex gap-1.5">
                          {Number(w.pendingAmount) > 0 && (
                            <button
                              onClick={() => {
                                setPaidModal({
                                  id: String(w.id),
                                  farmerName: String(w.farmerName),
                                  totalAmount: Number(w.totalAmount),
                                  paidAmount: Number(w.paidAmount),
                                  pendingAmount: Number(w.pendingAmount),
                                });
                                setPaidAddAmount(String(w.pendingAmount));
                                setPaidReceiver(user.id);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                            >
                              Mark as Paid
                            </button>
                          )}
                          {isAdmin && (
                            <button onClick={() => deleteEntry("work", String(w.id))} className="p-1.5 rounded-lg bg-red-100 text-red-700 hover:bg-red-200" title="ડિલીટ">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredReports.length > PAGE_SIZE && (
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs sm:text-sm">
                <div className="text-slate-500 font-semibold">
                  પાનું {safePage} / {totalPages} (કુલ {filteredReports.length} રેકોર્ડ)
                </div>
                <div className="flex gap-2">
                  <button
                    disabled={safePage <= 1}
                    onClick={() => setReportPage((p) => Math.max(1, p - 1))}
                    className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-700"
                  >
                    પાછળ
                  </button>
                  <button
                    disabled={safePage >= totalPages}
                    onClick={() => setReportPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 font-bold text-white"
                  >
                    આગળ
                  </button>
                </div>
              </div>
            )}
          </div>
          );
        })()}

        {/* MASTERS & USER CRUD FULL-PAGE TAB */}
        {tab === "masters" && isAdmin && (
          <div className="space-y-6">
            {/* Users List */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-bold text-xl text-slate-900 flex items-center gap-2"><Users className="w-5 h-5 text-emerald-700" /> સ્ટાફ અને યુઝર લિસ્ટ ({usersList.length})</h2>
                <button
                  onClick={() => setShowUserModal(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold"
                >
                  <Plus className="w-4 h-4" /> નવો સ્ટાફ ઉમેરો
                </button>
              </div>

              <div className="space-y-2.5">
                {usersList.map((u) => (
                  <div key={String(u.id)} className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
                    <div>
                      <div className="font-bold text-sm">{String(u.name)} ({String(u.role)})</div>
                      <div className="text-xs text-slate-500">{String(u.phone)} {u.canViewAll ? "• View All (Read-Only)" : ""}</div>
                    </div>
                    {u.id !== user.id && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <select
                          disabled={submitting}
                          value={String(u.assignedMachineId || "")}
                          onChange={(e) => runWithLoader(async () => {
                            await fetch("/api/users", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ id: u.id, assignedMachineId: e.target.value || null }),
                            });
                            showMsg("મશીન એસાઇનમેન્ટ અપડેટ થયું!");
                            await loadAll(user);
                          })}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white font-semibold"
                        >
                          <option value="">મશીન પસંદ કરો</option>
                          {masters.machines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                        </select>
                        <button
                          disabled={submitting}
                          onClick={() => runWithLoader(async () => {
                            await fetch("/api/users", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ id: u.id, canViewAll: !u.canViewAll }),
                            });
                            showMsg("View All પરમિશન અપડેટ થઈ!");
                            await loadAll(user);
                          })}
                          className="px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold"
                        >
                          {u.canViewAll ? "View All બંધ" : "View All આપો"}
                        </button>
                        <button
                          disabled={submitting}
                          onClick={() => runWithLoader(async () => {
                            await fetch("/api/users", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ id: u.id, forcePinReset: true }),
                            });
                            showMsg("PIN રીસેટ લાગુ કર્યો!");
                          })}
                          className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold"
                        >
                          PIN Reset
                        </button>
                        <button
                          disabled={submitting}
                          onClick={() => setConfirmModal({
                            title: "યુઝર બંધ કરો",
                            message: `શું તમે "${String(u.name)}" નું એકાઉન્ટ બંધ (Deactivate) કરવા માંગો છો?`,
                            confirmLabel: "હા, બંધ કરો",
                            onConfirm: () => runWithLoader(async () => {
                              await fetch(`/api/users?id=${u.id}`, { method: "DELETE" });
                              showMsg("યુઝર બંધ થઈ ગયો!");
                              await loadAll(user);
                            }),
                          })}
                          className="px-3 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700 text-xs font-bold"
                        >
                          બંધ કરો
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* 4 Dynamic Masters Full CRUD (Insert, Update, Delete) */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-bold text-xl text-slate-900 flex items-center gap-2"><Wrench className="w-5 h-5 text-emerald-700" /> ડાયનેમિક માસ્ટર્સ (Insert / Update / Delete)</h2>
                <button
                  onClick={() => { setMEditId(null); setMType(masterSubTab); setMName(""); setMExtra(""); setMTaluka(""); setShowMasterModal(true); }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-black text-white text-sm font-bold"
                >
                  <Plus className="w-4 h-4" /> નવું ઉમેરો
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  { id: "machine", label: `મશીન (${masters.machines.length})` },
                  { id: "crop", label: `પાક (${masters.crops.length})` },
                  { id: "taluka", label: `તાલુકો (${talukaList.length})` },
                  { id: "village", label: `ગામ (${masters.villages.length})` },
                  { id: "driver", label: `ડ્રાઈવર (${masters.drivers.length})` },
                ].map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setMasterSubTab(t.id as typeof masterSubTab)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border ${
                      masterSubTab === t.id ? "bg-emerald-700 text-white border-emerald-700" : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {masterSubTab === "machine" && masters.machines.map((m) => (
                  <div key={m.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{m.name}</div>
                      <div className="text-xs text-slate-500">{m.model || "-"}</div>
                    </div>
                    <div className="flex gap-1">
                      <button disabled={submitting} onClick={() => { setMEditId(m.id); setMType("machine"); setMName(m.name); setMExtra(m.model || ""); setShowMasterModal(true); }} className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800"><Edit3 className="w-4 h-4" /></button>
                      <button disabled={submitting} onClick={() => setConfirmModal({ title: "મશીન ડિલીટ કરો", message: `શું "${m.name}" ડિલીટ કરવું છે?`, onConfirm: () => runWithLoader(async () => { await fetch(`/api/masters?type=machine&id=${m.id}`, { method: "DELETE" }); showMsg("મશીન ડિલીટ થયું!"); await loadAll(user); }) })} className="p-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}

                {masterSubTab === "crop" && masters.crops.map((c) => (
                  <div key={c.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{c.name}</div>
                      <div className="text-xs text-emerald-700 font-bold">₹{c.defaultRate} / વીઘા</div>
                    </div>
                    <div className="flex gap-1">
                      <button disabled={submitting} onClick={() => { setMEditId(c.id); setMType("crop"); setMName(c.name); setMExtra(String(c.defaultRate)); setShowMasterModal(true); }} className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800"><Edit3 className="w-4 h-4" /></button>
                      <button disabled={submitting} onClick={() => setConfirmModal({ title: "પાક ડિલીટ કરો", message: `શું "${c.name}" ડિલીટ કરવો છે?`, onConfirm: () => runWithLoader(async () => { await fetch(`/api/masters?type=crop&id=${c.id}`, { method: "DELETE" }); showMsg("પાક ડિલીટ થયો!"); await loadAll(user); }) })} className="p-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}

                {masterSubTab === "taluka" && talukaList.map((t) => (
                  <div key={t} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{t}</div>
                      <div className="text-xs text-slate-500">ગામ: {masters.villages.filter((v) => v.taluka === t).length}</div>
                    </div>
                    <button
                      disabled={submitting}
                      onClick={() => setConfirmModal({
                        title: "તાલુકો ડિલીટ કરો",
                        message: `શું "${t}" તાલુકો ડિલીટ કરવો છે?`,
                        onConfirm: async () => {
                          setCustomTalukas((prev) => {
                            const next = prev.filter((x) => x !== t);
                            try { localStorage.setItem("harvester_custom_talukas", JSON.stringify(next)); } catch {}
                            return next;
                          });
                          showMsg(`તાલુકો "${t}" દૂર થયો!`);
                        },
                      })}
                      className="p-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                {masterSubTab === "village" && masters.villages.map((v) => (
                  <div key={v.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{v.name}</div>
                      <div className="text-xs text-slate-500">તાલુકો: {v.taluka || "-"}</div>
                    </div>
                    <div className="flex gap-1">
                      <button disabled={submitting} onClick={() => { setMEditId(v.id); setMType("village"); setMName(v.name); setMTaluka(v.taluka || ""); setShowMasterModal(true); }} className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800"><Edit3 className="w-4 h-4" /></button>
                      <button disabled={submitting} onClick={() => setConfirmModal({ title: "ગામ ડિલીટ કરો", message: `શું "${v.name}" ડિલીટ કરવું છે?`, onConfirm: () => runWithLoader(async () => { await fetch(`/api/masters?type=village&id=${v.id}`, { method: "DELETE" }); showMsg("ગામ ડિલીટ થયું!"); await loadAll(user); }) })} className="p-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}

                {masterSubTab === "driver" && masters.drivers.map((d) => (
                  <div key={d.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{d.name}</div>
                      <div className="text-xs text-slate-500">{d.phone || "-"} • {d.assignedMachine?.name || "-"}</div>
                    </div>
                    <div className="flex gap-1">
                      <button disabled={submitting} onClick={() => { setMEditId(d.id); setMType("driver"); setMName(d.name); setMExtra(d.phone || ""); setShowMasterModal(true); }} className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800"><Edit3 className="w-4 h-4" /></button>
                      <button disabled={submitting} onClick={() => setConfirmModal({ title: "ડ્રાઈવર ડિલીટ કરો", message: `શું "${d.name}" ડિલીટ કરવો છે?`, onConfirm: () => runWithLoader(async () => { await fetch(`/api/masters?type=driver&id=${d.id}`, { method: "DELETE" }); showMsg("ડ્રાઈવર ડિલીટ થયો!"); await loadAll(user); }) })} className="p-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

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
                  <button className="py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-sm">+ કંપની બનાવો</button>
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
              <button className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm">પાસવર્ડ અપડેટ કરો</button>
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
              <button className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-sm">નવો PIN સેવ કરો</button>
            </form>
          </div>
        )}
      </main>

      {/* MODAL 1: ADD WORK ENTRY */}
      {showWorkModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleWorkSubmit} className="bg-white rounded-2xl p-6 max-w-lg w-full space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-xl text-slate-900">નવી કામ / આવકની એન્ટ્રી</h3>
              <button type="button" onClick={() => setShowWorkModal(false)} className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200"><X className="w-5 h-5" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <SearchableSelectWithAdd
                label="તાલુકો"
                placeholder="તાલુકો પસંદ કરો"
                value={wTaluka}
                options={talukaList.map((t) => ({ value: t, label: t }))}
                onChange={(val) => { setWTaluka(val); setWVillage(""); }}
                onQuickAdd={quickAddTaluka}
                addPlaceholder="નવો તાલુકો લખો..."
              />
              <SearchableSelectWithAdd
                label="ગામ *"
                placeholder="ગામ શોધો / પસંદ કરો"
                value={wVillage}
                options={wVillageOptions}
                onChange={setWVillage}
                onQuickAdd={(name) => quickAddVillage(name, wTaluka)}
                addPlaceholder="નવું ગામ લખો..."
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <SearchableSelectWithAdd
                label="પાક *"
                placeholder="પાક શોધો"
                value={wCrop}
                options={masters.crops.map((c) => ({ value: c.name, label: c.name, subLabel: `₹${c.defaultRate}/વીઘા` }))}
                onChange={(val) => {
                  setWCrop(val);
                  const f = masters.crops.find((c) => c.name === val);
                  if (f) setWRate(String(f.defaultRate));
                }}
                onQuickAdd={quickAddCrop}
                addPlaceholder="નવો પાક લખો..."
                required
              />
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">હાર્વેસ્ટર મશીન *</label>
                <select value={wMachine} onChange={(e) => setWMachine(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                  {masters.machines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required value={wFarmer} onChange={(e) => setWFarmer(e.target.value)} placeholder="ખેડૂતનું નામ *" className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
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
                <label className="text-xs font-bold text-slate-600">પૈસા કોણે લીધા?</label>
                {user.role === "staff" && !user.canViewAll ? (
                  <div className="mt-1 px-3 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-sm font-bold text-slate-700">{user.name}</div>
                ) : (
                  <select value={wReceivedBy} onChange={(e) => setWReceivedBy(e.target.value)} className="w-full mt-1 px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                    {masters.staffUsers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                )}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowWorkModal(false)} className="flex-1 py-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm">રદ કરો</button>
              <button disabled={submitting} className="flex-1 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm flex items-center justify-center gap-2">
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? "સેવ થાય છે..." : "કામની એન્ટ્રી સેવ કરો"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 2: ADD EXPENSE */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleExpenseSubmit} className="bg-white rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-xl text-slate-900">નવો ખર્ચ ઉમેરો</h3>
              <button type="button" onClick={() => setShowExpenseModal(false)} className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: "diesel", label: "૧. ડીઝલ" },
                { id: "food", label: "૨. ખાવા-પીવાનું" },
                { id: "driver_advance", label: "૩. ડ્રાઈવર ઉપાડ" },
                { id: "spare_parts", label: "૪. સ્પેર પાર્ટ્સ/રિપેર" },
              ].map((c) => (
                <button type="button" key={c.id} onClick={() => setECat(c.id)} className={`py-2.5 px-3 rounded-xl text-sm font-bold border transition ${eCat === c.id ? "bg-emerald-700 text-white border-emerald-700" : "bg-slate-50 text-slate-700 border-slate-200"}`}>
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
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowExpenseModal(false)} className="flex-1 py-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm">રદ કરો</button>
              <button disabled={submitting} className="flex-1 py-3 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-sm flex items-center justify-center gap-2">
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? "સેવ થાય છે..." : "ખર્ચ સેવ કરો"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 3: ADD / EDIT BOOKING (NO APPROVAL NEEDED) */}
      {showBookingModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runWithLoader(async () => {
                const res = await fetch("/api/bookings", {
                  method: bEditId ? "PATCH" : "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    id: bEditId || undefined,
                    farmerName: bFarmer, phone: bPhone, village: bVillage, cropName: bCrop,
                    approxVigha: bVigha,
                    assignedStaffId: bStaffId || user.id,
                    assignedMachineId: bMachine || user.assignedMachineId || masters.machines[0]?.id,
                  }),
                });
                if (res.ok) {
                  setBEditId(null); setBFarmer(""); setBPhone(""); setBVillage(""); setBVigha("");
                  setShowBookingModal(false);
                  showMsg(bEditId ? "બુકિંગ અપડેટ થઈ ગયું!" : "બુકિંગ સફળતાપૂર્વક ઉમેરાઈ ગયું!");
                  await loadAll(user);
                }
              });
            }}
            className="bg-white rounded-2xl p-6 max-w-lg w-full space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-xl text-slate-900">{bEditId ? "બુકિંગ એડિટ કરો" : "નવું બુકિંગ ઉમેરો"}</h3>
              <button type="button" onClick={() => setShowBookingModal(false)} className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required value={bFarmer} onChange={(e) => setBFarmer(e.target.value)} placeholder="ખેડૂતનું નામ *" className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
              <input required value={bPhone} onChange={(e) => setBPhone(e.target.value)} placeholder="મોબાઇલ નંબર *" className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <SearchableSelectWithAdd
                label="તાલુકો"
                placeholder="તાલુકો પસંદ કરો"
                value={bTaluka}
                options={talukaList.map((t) => ({ value: t, label: t }))}
                onChange={(val) => { setBTaluka(val); setBVillage(""); }}
                onQuickAdd={quickAddTaluka}
                addPlaceholder="નવો તાલુકો લખો..."
              />
              <SearchableSelectWithAdd
                label="ગામ *"
                placeholder="ગામ શોધો / પસંદ કરો"
                value={bVillage}
                options={bVillageOptions}
                onChange={setBVillage}
                onQuickAdd={(name) => quickAddVillage(name, bTaluka)}
                addPlaceholder="નવું ગામ લખો..."
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <SearchableSelectWithAdd
                label="પાક *"
                placeholder="પાક શોધો"
                value={bCrop}
                options={masters.crops.map((c) => ({ value: c.name, label: c.name }))}
                onChange={setBCrop}
                onQuickAdd={quickAddCrop}
                addPlaceholder="નવો પાક લખો..."
                required
              />
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">અંદાજિત વીઘા</label>
                <input type="number" value={bVigha} onChange={(e) => setBVigha(e.target.value)} placeholder="વીઘા" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {isAdmin && (
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">સ્ટાફ (બદલો એટલે મશીન ઓટો સિલેક્ટ)</label>
                  <select
                    value={bStaffId}
                    onChange={(e) => {
                      const sid = e.target.value;
                      setBStaffId(sid);
                      const st = masters.staffUsers.find((u) => u.id === sid) as { assignedMachineId?: string | null } | undefined;
                      if (st?.assignedMachineId) {
                        setBMachine(st.assignedMachineId);
                      }
                    }}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
                  >
                    <option value="">-- સ્ટાફ પસંદ કરો --</option>
                    {masters.staffUsers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">મશીન</label>
                <select value={bMachine} onChange={(e) => setBMachine(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                  {masters.machines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowBookingModal(false)} className="flex-1 py-3 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm">રદ કરો</button>
              <button disabled={submitting} className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm flex items-center justify-center gap-2">
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? "સેવ થાય છે..." : "બુકિંગ સેવ કરો"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 4: MARK AS PAID (PARTIAL OR FULL PAYMENT) */}
      {paidModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handlePartialPaidSubmit} className="bg-white rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-slate-900">રકમ જમા કરો (Mark as Paid)</h3>
              <button type="button" onClick={() => setPaidModal(null)} className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm space-y-1">
              <div><strong>ખેડૂત:</strong> {paidModal.farmerName}</div>
              <div><strong>કુલ રકમ:</strong> ₹{paidModal.totalAmount} | <strong>મળેલ:</strong> ₹{paidModal.paidAmount}</div>
              <div className="text-red-600 font-bold">હાલ બાકી રકમ: ₹{paidModal.pendingAmount}</div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">આજે કેટલા રૂપિયા આવ્યા? (₹) *</label>
              <input
                required
                type="number"
                min={1}
                max={paidModal.pendingAmount}
                value={paidAddAmount}
                onChange={(e) => setPaidAddAmount(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-base font-bold"
              />
              <div className="text-xs text-emerald-700 font-bold mt-1">
                હવે બાકી રહેશે: ₹{Math.max(0, paidModal.pendingAmount - Number(paidAddAmount || 0))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">પૈસા કોણે લીધા?</label>
              {user.role === "staff" && !user.canViewAll ? (
                <div className="px-3 py-2 rounded-xl bg-slate-100 border text-sm font-bold">{user.name}</div>
              ) : (
                <select value={paidReceiver} onChange={(e) => setPaidReceiver(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  {masters.staffUsers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              )}
            </div>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setPaidModal(null)} className="flex-1 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm">રદ કરો</button>
              <button disabled={submitting} className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2">
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                કન્ફર્મ જમા કરો
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 5: FULL-FIELD EDIT (ADMIN DIRECT / STAFF REQUEST) */}
      {editModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={submitEditOrDirectSave} className="bg-white rounded-2xl p-6 max-w-lg w-full space-y-3 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-slate-900">
                {isAdmin ? "એન્ટ્રી અપડેટ કરો" : "એડિટ રિક્વેસ્ટ મોકલો"}
              </h3>
              <button type="button" onClick={() => setEditModal(null)} className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200"><X className="w-5 h-5" /></button>
            </div>
            {!isAdmin && <p className="text-xs text-slate-500">જ્યાં સુધી Admin Approve ન કરે ત્યાં સુધી જૂનો જ ડેટા દેખાશે.</p>}

            {editModal.type === "work" ? (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <input value={editModal.farmerName} onChange={(e) => setEditModal({ ...editModal, farmerName: e.target.value })} placeholder="ખેડૂતનું નામ" className="px-3 py-2 rounded-xl border text-sm" />
                  <input value={editModal.village} onChange={(e) => setEditModal({ ...editModal, village: e.target.value })} placeholder="ગામ" className="px-3 py-2 rounded-xl border text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input value={editModal.farmerPhone} onChange={(e) => setEditModal({ ...editModal, farmerPhone: e.target.value })} placeholder="મોબાઇલ" className="px-3 py-2 rounded-xl border text-sm" />
                  <input value={editModal.cropName} onChange={(e) => setEditModal({ ...editModal, cropName: e.target.value })} placeholder="પાક" className="px-3 py-2 rounded-xl border text-sm" />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <input type="number" step="0.01" value={editModal.vigha} onChange={(e) => setEditModal({ ...editModal, vigha: e.target.value })} placeholder="વીઘા" className="px-3 py-2 rounded-xl border text-sm" />
                  <input type="number" value={editModal.rate} onChange={(e) => setEditModal({ ...editModal, rate: e.target.value })} placeholder="ભાવ ₹" className="px-3 py-2 rounded-xl border text-sm" />
                  <input type="number" value={editModal.paidAmount} onChange={(e) => setEditModal({ ...editModal, paidAmount: e.target.value })} placeholder="મળેલ ₹" className="px-3 py-2 rounded-xl border text-sm" />
                </div>
              </>
            ) : (
              <input type="number" value={editModal.amount} onChange={(e) => setEditModal({ ...editModal, amount: e.target.value })} placeholder="નવી રકમ ₹" className="w-full px-3 py-2.5 rounded-xl border text-sm" />
            )}

            <input value={editModal.note} onChange={(e) => setEditModal({ ...editModal, note: e.target.value })} placeholder="નોંધ" className="w-full px-3 py-2.5 rounded-xl border text-sm" />
            {!isAdmin && (
              <input required value={editReason} onChange={(e) => setEditReason(e.target.value)} placeholder="સુધારાનું કારણ *" className="w-full px-3 py-2.5 rounded-xl border text-sm" />
            )}
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setEditModal(null)} className="flex-1 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm">રદ કરો</button>
              <button disabled={submitting} className="flex-1 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-sm">
                {isAdmin ? "અપડેટ સેવ કરો" : "રિક્વેસ્ટ મોકલો"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 6: CASH HANDOVER TRANSFER */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleTransferSubmit} className="bg-white rounded-2xl p-6 max-w-md w-full space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-slate-900">રોકડ જમા / ટ્રાન્સફર</h3>
              <button type="button" onClick={() => setShowTransferModal(false)} className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200"><X className="w-5 h-5" /></button>
            </div>
            <select required value={tToUser} onChange={(e) => setTToUser(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
              <option value="">-- પૈસા લેનાર પસંદ કરો --</option>
              {masters.staffUsers.filter((u) => u.id !== user.id).map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
            <input required type="number" value={tAmount} onChange={(e) => setTAmount(e.target.value)} placeholder="રકમ ₹ *" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
            <input value={tNote} onChange={(e) => setTNote(e.target.value)} placeholder="નોંધ" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowTransferModal(false)} className="flex-1 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm">રદ</button>
              <button disabled={submitting} className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm">જમા રિક્વેસ્ટ મોકલો</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 7: ADD USER */}
      {showUserModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch("/api/users", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: uName, phone: uPhone, email: uEmail, password: uPassword, pin: uPin, assignedMachineId: uMachine || null, canViewAll: uViewAll }),
              });
              if (res.ok) {
                setUName(""); setUPhone(""); setUEmail(""); setUPassword(""); setUPin(""); setUMachine(""); setUViewAll(false);
                setShowUserModal(false);
                showMsg("નવો સ્ટાફ ઉમેરાઈ ગયો!");
                loadAll(user);
              } else showMsg((await res.json()).error || "ભૂલ.");
            }}
            className="bg-white rounded-2xl p-6 max-w-md w-full space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-slate-900">નવો સ્ટાફ / યુઝર ઉમેરો</h3>
              <button type="button" onClick={() => setShowUserModal(false)} className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200"><X className="w-5 h-5" /></button>
            </div>
            <input required value={uName} onChange={(e) => setUName(e.target.value)} placeholder="નામ *" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input required value={uPhone} onChange={(e) => setUPhone(e.target.value)} placeholder="મોબાઇલ *" className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <input type="email" value={uEmail} onChange={(e) => setUEmail(e.target.value)} placeholder="Email (OTP માટે)" className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <PasswordInput required value={uPassword} onChange={(e) => setUPassword(e.target.value)} placeholder="પાસવર્ડ *" inputClassName="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <PasswordInput maxLength={4} value={uPin} onChange={(e) => setUPin(e.target.value.replace(/\D/g, ""))} placeholder="4-Digit PIN" inputClassName="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <select value={uMachine} onChange={(e) => setUMachine(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
              <option value="">-- સોંપેલ હાર્વેસ્ટર મશીન --</option>
              {masters.machines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <input type="checkbox" checked={uViewAll} onChange={(e) => setUViewAll(e.target.checked)} />
              સિનિયર સ્ટાફ 'View All' (Read-Only)
            </label>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowUserModal(false)} className="flex-1 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm">રદ</button>
              <button className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm">યુઝર સેવ કરો</button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 8: ADD / EDIT MASTER */}
      {showMasterModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runWithLoader(async () => {
                if (mType === "taluka") {
                  await quickAddTaluka(mName.trim());
                  setMEditId(null); setMName(""); setShowMasterModal(false);
                  return;
                }
                const res = await fetch("/api/masters", {
                  method: mEditId ? "PATCH" : "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    id: mEditId || undefined,
                    type: mType,
                    name: mName,
                    defaultRate: mType === "crop" ? Number(mExtra || 1000) : undefined,
                    phone: mType === "driver" ? mExtra : undefined,
                    model: mType === "machine" ? mExtra : undefined,
                    taluka: mType === "village" ? mTaluka : undefined,
                  }),
                });
                if (res.ok) {
                  setMEditId(null); setMName(""); setMExtra(""); setMTaluka(""); setShowMasterModal(false);
                  showMsg(mEditId ? "માસ્ટર અપડેટ થયું!" : "માસ્ટર ડેટા ઉમેરાયો!");
                  await loadAll(user);
                }
              });
            }}
            className="bg-white rounded-2xl p-6 max-w-md w-full space-y-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-slate-900">{mEditId ? "માસ્ટર અપડેટ કરો" : "ડાયનેમિક માસ્ટર ઉમેરો"}</h3>
              <button type="button" onClick={() => setShowMasterModal(false)} className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200"><X className="w-5 h-5" /></button>
            </div>
            {!mEditId && (
              <select value={mType} onChange={(e) => setMType(e.target.value as typeof mType)} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm">
                <option value="machine">નવું મશીન (Harvester)</option>
                <option value="crop">નવો પાક (Crop)</option>
                <option value="taluka">નવો તાલુકો (Taluka)</option>
                <option value="village">નવું ગામ (Village)</option>
                <option value="driver">નવો ડ્રાઈવર (Driver)</option>
              </select>
            )}
            <input required value={mName} onChange={(e) => setMName(e.target.value)} placeholder={mType === "taluka" ? "તાલુકાનું નામ *" : "નામ *"} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
            {mType === "village" ? (
              <SearchableSelectWithAdd
                label="તાલુકો *"
                placeholder="તાલુકો પસંદ કરો"
                value={mTaluka}
                options={talukaList.map((t) => ({ value: t, label: t }))}
                onChange={setMTaluka}
                onQuickAdd={quickAddTaluka}
                addPlaceholder="નવો તાલુકો લખો..."
                required
              />
            ) : mType !== "taluka" ? (
              <input value={mExtra} onChange={(e) => setMExtra(e.target.value)} placeholder={mType === "crop" ? "વીઘા ભાવ ₹" : mType === "driver" ? "મોબાઇલ નંબર" : "મોડલ / નોંધ"} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
            ) : null}
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowMasterModal(false)} className="flex-1 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm">રદ</button>
              <button disabled={submitting} className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm flex items-center justify-center gap-2">
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {mEditId ? "અપડેટ કરો" : "+ ઉમેરો"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 9: CONFIRM DELETE POPUP */}
      {confirmModal && (
        <div className="fixed inset-0 z-[140] bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <h3 className="font-extrabold text-lg text-slate-900">{confirmModal.title}</h3>
            <p className="text-sm text-slate-600">{confirmModal.message}</p>
            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm"
              >
                રદ કરો
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  const fn = confirmModal.onConfirm;
                  setConfirmModal(null);
                  await fn();
                }}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm"
              >
                {confirmModal.confirmLabel || "હા, ડિલીટ કરો"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
