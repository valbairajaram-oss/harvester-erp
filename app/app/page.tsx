"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Tractor, LogOut, PlusCircle, Receipt, CalendarCheck, CheckCircle2, XCircle,
  Download, Filter, Users, Settings, MessageCircle, Wifi, WifiOff, RefreshCw,
  Shield, Wrench, PhoneCall, KeyRound, Edit3, Loader2, X, Plus, Trash2,
  Menu, Home, Wallet, Bell
} from "lucide-react";
import { enqueueOfflineItem, getOfflineQueue, syncOfflineQueue } from "@/lib/offlineSync";
import PasswordInput from "@/components/PasswordInput";
import SearchableSelectWithAdd from "@/components/SearchableSelectWithAdd";

interface LocationPrefs {
  defaultCountry: string;
  defaultState: string;
  defaultDistrict: string;
  defaultTaluka: string;
  defaultVillage: string;
  hideCountry: boolean;
  hideState: boolean;
  hideDistrict: boolean;
  hideTaluka: boolean;
}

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
  locationPrefs?: LocationPrefs;
  menuPermissions?: Record<string, boolean>;
}

interface MasterData {
  machines: { id: string; name: string; model?: string; numberPlate?: string }[];
  crops: { id: string; name: string; defaultRate: number }[];
  countries: { id: string; name: string }[];
  states: { id: string; name: string; countryId?: string | null; country?: { id: string; name: string } | null }[];
  districts: { id: string; name: string; stateId?: string | null; state?: { id: string; name: string } | null }[];
  talukas: { id: string; name: string; districtId?: string | null; district?: { id: string; name: string } | null }[];
  villages: { id: string; name: string; talukaId?: string | null; taluka?: string | null; talukaRef?: { id: string; name: string } | null }[];
  drivers: { id: string; name: string; phone?: string; assignedMachineId?: string | null; assignedMachine?: { name: string } }[];
  staffUsers: { id: string; name: string; role: string; phone: string }[];
}

export default function ErpAppPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"home" | "work" | "expense" | "bookings" | "ledger" | "approvals" | "reports" | "masters" | "super_settings" | "profile">("home");
  const [superSubTab, setSuperSubTab] = useState<"sql_export" | "other">("sql_export");
  const [afStatus, setAfStatus] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [afStaff, setAfStaff] = useState("");
  const [toast, setToast] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<Record<string, unknown>[]>([]);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const prevUnreadRef = useRef<number | null>(null);
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [selectedNotif, setSelectedNotif] = useState<Record<string, unknown> | null>(null);
  const [permModal, setPermModal] = useState<{
    userId: string;
    name: string;
    perms: Record<string, boolean>;
    locHide: { hideCountry: boolean; hideState: boolean; hideDistrict: boolean; hideTaluka: boolean };
  } | null>(null);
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
    machines: [], crops: [], countries: [], states: [], districts: [], talukas: [], villages: [], drivers: [], staffUsers: [],
  });
  const [masterSubTab, setMasterSubTab] = useState<"machine" | "crop" | "country" | "state" | "district" | "taluka" | "village" | "driver">("machine");
  const [locPrefs, setLocPrefs] = useState<LocationPrefs>({
    defaultCountry: "ભારત",
    defaultState: "ગુજરાત",
    defaultDistrict: "",
    defaultTaluka: "",
    defaultVillage: "",
    hideCountry: false,
    hideState: false,
    hideDistrict: false,
    hideTaluka: false,
  });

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
  const [fEntryType, setFEntryType] = useState<"" | "credit" | "debit" | "transfer">("");
  const [fStaff, setFStaff] = useState("");
  const [fCountry, setFCountry] = useState("");
  const [fState, setFState] = useState("");
  const [fDistrict, setFDistrict] = useState("");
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

  // Work Entry Form (Country -> State -> District -> Taluka -> Village -> Crop)
  const [wFarmer, setWFarmer] = useState("");
  const [wPhone, setWPhone] = useState("");
  const [wCountry, setWCountry] = useState("ભારત");
  const [wState, setWState] = useState("ગુજરાત");
  const [wDistrict, setWDistrict] = useState("");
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

  // Booking Form (Country -> State -> District -> Taluka -> Village -> Crop + Edit mode)
  const [bEditId, setBEditId] = useState<string | null>(null);
  const [bFarmer, setBFarmer] = useState("");
  const [bPhone, setBPhone] = useState("");
  const [bCountry, setBCountry] = useState("ભારત");
  const [bState, setBState] = useState("ગુજરાત");
  const [bDistrict, setBDistrict] = useState("");
  const [bTaluka, setBTaluka] = useState("");
  const [bVillage, setBVillage] = useState("");
  const [bCrop, setBCrop] = useState("ઘઉં");
  const [bVigha, setBVigha] = useState("");
  const [bMachine, setBMachine] = useState("");
  const [bStaffId, setBStaffId] = useState("");

  // Booking Filters
  const [bfFarmer, setBfFarmer] = useState("");
  const [bfStaff, setBfStaff] = useState("");
  const [bfCountry, setBfCountry] = useState("");
  const [bfState, setBfState] = useState("");
  const [bfDistrict, setBfDistrict] = useState("");
  const [bfTaluka, setBfTaluka] = useState("");
  const [bfVillage, setBfVillage] = useState("");
  const [bfMachine, setBfMachine] = useState("");
  const [bfStatus, setBfStatus] = useState<"pending" | "cancelled" | "completed">("pending");
  const [selectedCompanyId, setSelectedCompanyId] = useState("");

  // Work Tab Filters (Staff & Machine shown only for Admin / ViewAll)
  const [wfFarmer, setWfFarmer] = useState("");
  const [wfCountry, setWfCountry] = useState("");
  const [wfState, setWfState] = useState("");
  const [wfDistrict, setWfDistrict] = useState("");
  const [wfTaluka, setWfTaluka] = useState("");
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

  // Ledger (Cash Handover History) Filters
  const [lfFromUser, setLfFromUser] = useState("");
  const [lfToUser, setLfToUser] = useState("");
  const [lfStatus, setLfStatus] = useState("");
  const [lfFromDate, setLfFromDate] = useState("");
  const [lfToDate, setLfToDate] = useState("");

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
  const [mType, setMType] = useState<"machine" | "crop" | "country" | "state" | "district" | "taluka" | "village" | "driver">("machine");
  const [mName, setMName] = useState("");
  const [mExtra, setMExtra] = useState("");
  const [mParentName, setMParentName] = useState("");
  const [mTaluka, setMTaluka] = useState("");

  // User Add / Edit Form
  const [uEditId, setUEditId] = useState<string | null>(null);
  const [uName, setUName] = useState("");
  const [uPhone, setUPhone] = useState("");
  const [uEmail, setUEmail] = useState("");
  const [uPassword, setUPassword] = useState("");
  const [uPin, setUPin] = useState("");
  const [uMachine, setUMachine] = useState("");
  const [uViewAll, setUViewAll] = useState(false);
  const [uRole, setURole] = useState<"staff" | "admin">("staff");
  const [uCompanyId, setUCompanyId] = useState("");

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
    const mineQuery = onlyMineFlag ? "onlyMine=true" : "";
    const dashParams = [mineQuery, compParam].filter(Boolean).join("&");
    const bookParams = [`status=${activeBookingStatus}`, mineQuery, compParam].filter(Boolean).join("&");

    try {
      const [mRes, dRes, wRes, eRes, bRes, tRes, erRes] = await Promise.all([
        fetch(`/api/masters${compParam ? `?${compParam}` : ""}`),
        fetch(`/api/dashboard${dashParams ? `?${dashParams}` : ""}`),
        fetch(`/api/work-entries?${q.toString()}`),
        fetch(`/api/expenses?${q.toString()}`),
        fetch(`/api/bookings?${bookParams}`),
        fetch(`/api/transfers${dashParams ? `?${dashParams}` : ""}`),
        fetch(`/api/edit-requests${dashParams ? `?${dashParams}` : ""}`),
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
          setWMachine((prev) => u.assignedMachineId || prev || defaultM);
          setEMachine((prev) => u.assignedMachineId || prev || defaultM);
          setBMachine((prev) => u.assignedMachineId || prev || defaultM);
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
      if (u.role === "admin" || u.role === "super_admin" || u.canViewAll) {
        const nRes = await fetch(`/api/notifications${compParam ? `?${compParam}` : ""}`);
        if (nRes.ok) {
          const nData = await nRes.json();
          setNotifications(nData.notifications || []);
          setUnreadNotifs(Number(nData.unreadCount || 0));
        }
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
    } catch {
      showMsg("સર્વર સાથે કનેક્ટ કરવામાં ભૂલ આવી — કૃપા કરીને ફરી પ્રયાસ કરો.");
    }
  }, [fFrom, fTo, fMachine, fCrop, fStatus, onlyMine, bfStatus, selectedCompanyId, wCrop]);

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
      if (data.user.locationPrefs) {
        const lp = data.user.locationPrefs;
        setLocPrefs(lp);
        setWCountry(lp.defaultCountry || "ભારત");
        setWState(lp.defaultState || "ગુજરાત");
        setWDistrict(lp.defaultDistrict || "");
        setWTaluka(lp.defaultTaluka || "");
        setWVillage(lp.defaultVillage || "");
        setBCountry(lp.defaultCountry || "ભારત");
        setBState(lp.defaultState || "ગુજરાત");
        setBDistrict(lp.defaultDistrict || "");
        setBTaluka(lp.defaultTaluka || "");
        setBVillage(lp.defaultVillage || "");
        // Default select filters too (user can still change to "બધા ...")
        setBfCountry(lp.defaultCountry || "");
        setBfState(lp.defaultState || "");
        setBfDistrict(lp.defaultDistrict || "");
        setBfTaluka(lp.defaultTaluka || "");
        setBfVillage(lp.defaultVillage || "");
        setWfCountry(lp.defaultCountry || "");
        setWfState(lp.defaultState || "");
        setWfDistrict(lp.defaultDistrict || "");
        setWfTaluka(lp.defaultTaluka || "");
        setWfVillage(lp.defaultVillage || "");
        setFCountry(lp.defaultCountry || "");
        setFState(lp.defaultState || "");
        setFDistrict(lp.defaultDistrict || "");
        setFTaluka(lp.defaultTaluka || "");
        setFVillage(lp.defaultVillage || "");
      }
      setWReceivedBy(data.user.id);
      setPaidReceiver(data.user.id);
      if (data.user.assignedMachineId) {
        setWMachine(data.user.assignedMachineId);
        setEMachine(data.user.assignedMachineId);
        setBMachine(data.user.assignedMachineId);
      }
      try {
        const savedTab = localStorage.getItem("harvester_active_tab");
        const validTabs = ["home", "bookings", "work", "expense", "ledger", "approvals", "reports", "masters", "super_settings", "profile"];
        if (savedTab && validTabs.includes(savedTab)) {
          const canAccess =
            (savedTab !== "masters" || data.user.role === "admin" || data.user.role === "super_admin") &&
            (savedTab !== "reports" || data.user.role === "admin" || data.user.role === "super_admin" || data.user.canViewAll) &&
            (savedTab !== "super_settings" || data.user.role === "super_admin");
          if (canAccess) setTab(savedTab as typeof tab);
        }
      } catch {}
      await loadAll(data.user, false);
      setLoading(false);
    })();

    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  // Silent background polling for Admin/ViewAll notifications (every 15s + on app focus, zero loader)
  useEffect(() => {
    if (!user || (user.role !== "admin" && user.role !== "super_admin" && !user.canViewAll)) return;
    let active = true;
    const compParam = user.role === "super_admin" && selectedCompanyId ? `?companyId=${selectedCompanyId}` : "";

    const pollNotifications = async () => {
      if (!active || document.visibilityState !== "visible" || !navigator.onLine) return;
      try {
        const res = await fetch(`/api/notifications${compParam}`, { cache: "no-store" });
        if (!res.ok || !active) return;
        const nData = await res.json();
        const newUnread = Number(nData.unreadCount || 0);
        setNotifications(nData.notifications || []);
        setUnreadNotifs(newUnread);
        if (prevUnreadRef.current !== null && newUnread > prevUnreadRef.current) {
          showMsg("🔔 નવી સ્ટાફ પ્રવૃત્તિ આવી છે!");
          if (typeof navigator !== "undefined" && "vibrate" in navigator) {
            try { navigator.vibrate(150); } catch {}
          }
        }
        prevUnreadRef.current = newUnread;
      } catch {
        // Silent fail on transient network drop
      }
    };

    const timer = setInterval(pollNotifications, 15000);
    const onVisible = () => {
      if (document.visibilityState === "visible") pollNotifications();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [user, selectedCompanyId]);

  // Persist active tab across page refreshes
  useEffect(() => {
    if (loading || !user) return;
    try {
      localStorage.setItem("harvester_active_tab", tab);
    } catch {}
  }, [tab, loading, user]);

  const logout = async () => {
    try { localStorage.removeItem("harvester_active_tab"); } catch {}
    await fetch("/api/auth/me", { method: "POST" });
    router.push("/login");
  };

  const talukaList = masters.talukas.map((t) => t.name);

  const quickAddCountry = async (name: string) => {
    const res = await fetch("/api/masters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "country", name }),
    });
    if (res.ok && user) { await loadAll(user); showMsg(`દેશ "${name}" ઉમેરાયો!`); }
    return name;
  };

  const quickAddState = async (name: string, countryName?: string) => {
    const res = await fetch("/api/masters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "state", name, countryName }),
    });
    if (res.ok && user) { await loadAll(user); showMsg(`રાજ્ય "${name}" ઉમેરાયું!`); }
    return name;
  };

  const quickAddDistrict = async (name: string, stateName?: string) => {
    const res = await fetch("/api/masters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "district", name, stateName }),
    });
    if (res.ok && user) { await loadAll(user); showMsg(`જિલ્લો "${name}" ઉમેરાયો!`); }
    return name;
  };

  const quickAddTaluka = async (name: string, districtName?: string) => {
    const res = await fetch("/api/masters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "taluka", name, districtName }),
    });
    if (res.ok && user) { await loadAll(user); showMsg(`તાલુકો "${name}" ઉમેરાયો!`); }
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
    if (wPhone && !/^\d{10}$/.test(wPhone)) {
      showMsg("મોબાઇલ નંબર બરાબર ૧૦ આંકડાનો હોવો જરૂરી છે.");
      return;
    }
    setSubmitting(true);
    try {
      const total = Number(wVigha) * Number(wRate);
      const paid = Number(wPaid || 0);
      const payload = {
        farmerName: wFarmer,
        farmerPhone: wPhone,
        country: wCountry || locPrefs.defaultCountry || null,
        state: wState || locPrefs.defaultState || null,
        district: wDistrict || locPrefs.defaultDistrict || null,
        taluka: wTaluka || locPrefs.defaultTaluka || null,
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

  const printPdfTable = (title: string, headers: string[], rows: string[][]) => {
    const win = window.open("", "_blank");
    if (!win) return;
    const ths = headers.map((h) => `<th>${h}</th>`).join("");
    const trs = rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("");
    win.document.write(`<!DOCTYPE html><html lang="gu"><head><meta charset="utf-8"><title>${title}</title>
      <style>
        body { font-family: "Noto Sans Gujarati", "Segoe UI", sans-serif; padding: 24px; color: #0f172a; }
        h1 { font-size: 20px; color: #064e3b; margin-bottom: 4px; }
        p { font-size: 12px; color: #475569; margin-bottom: 16px; }
        table { width: 100%; border-collapse: collapse; font-size: 12px; }
        th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
        th { background: #f1f5f9; font-weight: bold; }
      </style></head><body>
      <h1>🚜 ${user?.companyName || "મહાદેવ હાર્વેસ્ટર"} — ${title}</h1>
      <p>તારીખ: ${new Date().toISOString().slice(0, 10)} | કુલ રેકોર્ડ: ${rows.length}</p>
      <table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>
      <script>window.onload = () => { window.print(); };</script>
      </body></html>`);
    win.document.close();
  };

  const formatLocLine = (item: { country?: unknown; state?: unknown; district?: unknown; taluka?: unknown; village?: unknown }) => {
    const parts: string[] = [];
    if (item.village) parts.push(String(item.village));
    if (!locPrefs.hideTaluka && item.taluka) parts.push(String(item.taluka));
    if (!locPrefs.hideDistrict && item.district) parts.push(String(item.district));
    if (!locPrefs.hideState && item.state) parts.push(String(item.state));
    if (!locPrefs.hideCountry && item.country) parts.push(String(item.country));
    return parts.join(", ");
  };

  const getLocExportHeaders = () => [
    ...(!locPrefs.hideCountry ? ["દેશ"] : []),
    ...(!locPrefs.hideState ? ["રાજ્ય"] : []),
    ...(!locPrefs.hideDistrict ? ["જિલ્લો"] : []),
    ...(!locPrefs.hideTaluka ? ["તાલુકો"] : []),
    "ગામ",
  ];

  const getLocExportValues = (item: { country?: unknown; state?: unknown; district?: unknown; taluka?: unknown; village?: unknown }) => [
    ...(!locPrefs.hideCountry ? [String(item.country || "")] : []),
    ...(!locPrefs.hideState ? [String(item.state || "")] : []),
    ...(!locPrefs.hideDistrict ? [String(item.district || "")] : []),
    ...(!locPrefs.hideTaluka ? [String(item.taluka || "")] : []),
    String(item.village || ""),
  ];

  const openNotification = async (n: Record<string, unknown>) => {
    setSelectedNotif(n);
    setShowNotifModal(true);
    if (!n.isRead) {
      setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, isRead: true } : item)));
      setUnreadNotifs((c) => Math.max(0, c - 1));
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: n.id }),
      }).catch(() => {});
    }
  };

  const markAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setUnreadNotifs(0);
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true, companyId: user?.role === "super_admin" ? selectedCompanyId : undefined }),
    }).catch(() => {});
    showMsg("બધા નોટિફિકેશન વાંચ્યા તરીકે માર્ક થયા!");
  };

  if (loading || !user) {
    return <div className="min-h-screen flex items-center justify-center text-emerald-800 font-bold">લોડ થઈ રહ્યું છે...</div>;
  }

  const isAdmin = user.role === "admin" || user.role === "super_admin";

  const canSeeTab = (tabId: string) => {
    if (isAdmin) return true;
    const mp = user.menuPermissions || {};
    if (tabId === "reports") return user.canViewAll && mp.reports !== false;
    return mp[tabId] !== false;
  };

  const wStateOptions = masters.states
    .filter((s) => !wCountry || !s.country?.name || s.country.name === wCountry)
    .map((s) => ({ value: s.name, label: s.name }));

  const wDistrictOptions = masters.districts
    .filter((d) => !wState || !d.state?.name || d.state.name === wState)
    .map((d) => ({ value: d.name, label: d.name }));

  const wTalukaOptions = masters.talukas
    .filter((t) => !wDistrict || !t.district?.name || t.district.name === wDistrict)
    .map((t) => ({ value: t.name, label: t.name }));

  const wVillageOptions = masters.villages
    .filter((v) => !wTaluka || !v.taluka || v.taluka === wTaluka)
    .map((v) => ({ value: v.name, label: v.name, subLabel: v.taluka || undefined }));

  const bStateOptions = masters.states
    .filter((s) => !bCountry || !s.country?.name || s.country.name === bCountry)
    .map((s) => ({ value: s.name, label: s.name }));

  const bDistrictOptions = masters.districts
    .filter((d) => !bState || !d.state?.name || d.state.name === bState)
    .map((d) => ({ value: d.name, label: d.name }));

  const bTalukaOptions = masters.talukas
    .filter((t) => !bDistrict || !t.district?.name || t.district.name === bDistrict)
    .map((t) => ({ value: t.name, label: t.name }));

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
                    runWithLoader(async () => {
                      await loadAll(user, checked);
                    });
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
            <button
              type="button"
              disabled={submitting}
              onClick={() => runWithLoader(async () => {
                await loadAll(user);
                showMsg("ડેટા રિફ્રેશ થઈ ગયો!");
              })}
              className="p-2 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white"
              title="રિફ્રેશ કરો"
            >
              <RefreshCw className={`w-4 h-4 ${submitting ? "animate-spin" : ""}`} />
            </button>
            {(isAdmin || user.canViewAll) && (
              <button
                type="button"
                onClick={() => { setSelectedNotif(null); setShowNotifModal(true); }}
                className="relative p-2 rounded-lg bg-emerald-800 hover:bg-emerald-700 text-white"
                title="સ્ટાફ નોટિફિકેશન"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifs > 0 && (
                  <span className="absolute -top-1 -right-1 px-1.5 min-w-[18px] h-[18px] rounded-full bg-red-500 text-white text-[10px] font-extrabold flex items-center justify-center">
                    {unreadNotifs}
                  </span>
                )}
              </button>
            )}
            <button onClick={logout} className="hidden sm:inline-flex p-2 rounded-lg bg-emerald-800 hover:bg-emerald-700" title="લોગઆઉટ">
              <LogOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white"
              title="મેનુ"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs (Desktop) */}
        <div className="hidden md:block bg-emerald-950/60 border-t border-emerald-800 overflow-x-auto">
          <div className="max-w-7xl mx-auto px-4 flex gap-1 py-1.5 text-xs sm:text-sm font-bold whitespace-nowrap items-center">
            {[
              ...(canSeeTab("home") ? [{ id: "home", label: "ડેશબોર્ડ" }] : []),
              ...(canSeeTab("bookings") ? [{ id: "bookings", label: `બુકિંગ (${bookings.length})` }] : []),
              ...(canSeeTab("work") ? [{ id: "work", label: `કામની એન્ટ્રી (${works.length})` }] : []),
              ...(canSeeTab("expense") ? [{ id: "expense", label: `ખર્ચ (${expenses.length})` }] : []),
              ...(canSeeTab("ledger") ? [{ id: "ledger", label: "રોકડ ખાતું" }] : []),
              ...(canSeeTab("approvals") ? [{ id: "approvals", label: `એપ્રૂવલ (${(dashboard?.summary?.pendingTransfersCount || 0) + editRequests.filter((r) => r.status === "pending").length})` }] : []),
              ...(canSeeTab("reports") ? [{ id: "reports", label: "રિપોર્ટ્સ & ફિલ્ટર" }] : []),
              ...(isAdmin ? [{ id: "masters", label: "માસ્ટર & યુઝર્સ" }] : []),
              ...(user.role === "super_admin" ? [{ id: "super_settings", label: "સુપર સેટિંગ્સ" }] : []),
              ...(canSeeTab("profile") ? [{ id: "profile", label: "સેટિંગ્સ / PIN" }] : []),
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
                runWithLoader(async () => {
                  await loadAll(user, checked);
                });
              }}
            />
            ફક્ત મારો ડેટા (Only My Data)
          </label>
          <span>{onlyMine ? "મારો ડેટા" : "બધો ડેટા"}</span>
        </div>
      )}

      {/* Top-Right Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-[250] bg-white opacity-100 text-emerald-950 px-5 py-3.5 rounded-2xl shadow-2xl font-extrabold text-sm border-2 border-emerald-500 ring-4 ring-emerald-400/30 flex items-center gap-3 max-w-[92vw]">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{toast}</span>
          <button onClick={() => setToast("")} className="text-slate-500 hover:text-slate-900"><X className="w-4 h-4" /></button>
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

      <main className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6 pb-24 md:pb-8 space-y-6">
        {/* HOME TAB */}
        {tab === "home" && (
          <div className="space-y-6">
            {(user.canViewAll || isAdmin) && (
              <div className="bg-white rounded-2xl px-5 py-3.5 border border-emerald-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div className="text-sm font-bold text-slate-800">
                  ડેશબોર્ડ ડેટા વ્યૂ: <span className="text-emerald-700">{onlyMine ? "ફક્ત મારો ડેટા" : "બધો કંપની ડેટા"}</span>
                </div>
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs sm:text-sm font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyMine}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setOnlyMine(checked);
                      runWithLoader(async () => {
                        await loadAll(user, checked);
                      });
                    }}
                  />
                  ફક્ત મારો ડેટા (Only My Data)
                </label>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {canSeeTab("bookings") && (
              <button onClick={() => {
                setTab("bookings");
                setBEditId(null); setBFarmer(""); setBPhone("");
                setBCountry(locPrefs.defaultCountry || "ભારત"); setBState(locPrefs.defaultState || "ગુજરાત");
                setBDistrict(locPrefs.defaultDistrict || ""); setBTaluka(locPrefs.defaultTaluka || ""); setBVillage(locPrefs.defaultVillage || "");
                setBMachine(user.assignedMachineId || masters.machines[0]?.id || "");
                setShowBookingModal(true);
              }} className="bg-amber-500 hover:bg-amber-600 text-white p-6 rounded-2xl shadow-md flex items-center gap-4 text-left transition">
                <CalendarCheck className="w-10 h-10 shrink-0" />
                <div>
                  <div className="text-xl font-extrabold">૧. નવું બુકિંગ</div>
                  <div className="text-xs text-amber-100 mt-0.5">આજના ગામ અને ખેડૂત ({bookings.length} બાકી)</div>
                </div>
              </button>
              )}
              {canSeeTab("work") && (
              <button onClick={() => { setTab("work"); setWMachine(user.assignedMachineId || masters.machines[0]?.id || ""); setShowWorkModal(true); }} className="bg-emerald-700 hover:bg-emerald-800 text-white p-6 rounded-2xl shadow-md flex items-center gap-4 text-left transition">
                <PlusCircle className="w-10 h-10 shrink-0" />
                <div>
                  <div className="text-xl font-extrabold">૨. નવી આવક / કામ</div>
                  <div className="text-xs text-emerald-100 mt-0.5">વીઘા × ભાવ અને WhatsApp બિલ</div>
                </div>
              </button>
              )}
              {canSeeTab("expense") && (
              <button onClick={() => { setTab("expense"); setEMachine(user.assignedMachineId || masters.machines[0]?.id || ""); setShowExpenseModal(true); }} className="bg-slate-800 hover:bg-slate-900 text-white p-6 rounded-2xl shadow-md flex items-center gap-4 text-left transition">
                <Receipt className="w-10 h-10 shrink-0" />
                <div>
                  <div className="text-xl font-extrabold">૩. ખર્ચ / ડીઝલ</div>
                  <div className="text-xs text-slate-300 mt-0.5">ડીઝલ, ડ્રાઈવર ઉપાડ, રિપેરિંગ</div>
                </div>
              </button>
              )}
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
            if (wfCountry && String(w.country || "") !== wfCountry) return false;
            if (wfState && String(w.state || "") !== wfState) return false;
            if (wfDistrict && String(w.district || "") !== wfDistrict) return false;
            if (wfTaluka && String(w.taluka || "") !== wfTaluka) return false;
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
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const headers = ["તારીખ", "સ્ટાફ", "ખેડૂત", "મોબાઇલ", ...getLocExportHeaders(), "પાક", "મશીન", "વીઘા", "ભાવ", "કુલ ₹", "મળેલ ₹", "બાકી ₹"];
                    const rows = filteredWorks.map((w) => [
                      String(w.date).slice(0, 10),
                      String((w.createdBy as { name?: string })?.name || ""),
                      String(w.farmerName || ""),
                      String(w.farmerPhone || ""),
                      ...getLocExportValues(w),
                      String(w.cropName || ""),
                      String((w.machine as { name?: string })?.name || ""),
                      String(w.vigha || ""),
                      String(w.rate || ""),
                      String(w.totalAmount || ""),
                      String(w.paidAmount || ""),
                      String(w.pendingAmount || ""),
                    ]);
                    const csv = [headers, ...rows].map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
                    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = "Work_Entries.csv";
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow"
                >
                  <Download className="w-4 h-4" /> CSV ડાઉનલોડ
                </button>
                <button
                  type="button"
                  onClick={() =>
                    printPdfTable(
                      "કામ અને આવકની યાદી",
                      ["તારીખ", "સ્ટાફ", "ખેડૂત", ...getLocExportHeaders(), "પાક", "મશીન", "વીઘા×ભાવ", "કુલ ₹", "મળેલ ₹", "બાકી ₹"],
                      filteredWorks.map((w) => [
                        String(w.date).slice(0, 10),
                        String((w.createdBy as { name?: string })?.name || "-"),
                        String(w.farmerName || ""),
                        ...getLocExportValues(w),
                        String(w.cropName || ""),
                        String((w.machine as { name?: string })?.name || "-"),
                        `${w.vigha} × ₹${w.rate}`,
                        `₹${w.totalAmount}`,
                        `₹${w.paidAmount}`,
                        `₹${w.pendingAmount}`,
                      ])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-black text-white font-bold text-sm shadow"
                >
                  <Download className="w-4 h-4" /> PDF ડાઉનલોડ
                </button>
                <button
                  onClick={() => {
                    setWCountry(locPrefs.defaultCountry || "ભારત");
                    setWState(locPrefs.defaultState || "ગુજરાત");
                    setWDistrict(locPrefs.defaultDistrict || "");
                    setWTaluka(locPrefs.defaultTaluka || "");
                    setWVillage(locPrefs.defaultVillage || "");
                    setWMachine(user.assignedMachineId || masters.machines[0]?.id || "");
                    setWReceivedBy(user.id);
                    setShowWorkModal(true);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow"
                >
                  <Plus className="w-4 h-4" /> નવી કામની એન્ટ્રી ઉમેરો
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5">
              <input value={wfFarmer} onChange={(e) => setWfFarmer(e.target.value)} placeholder="ખેડૂતનું નામ..." className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              {!locPrefs.hideCountry && (
                <select value={wfCountry} onChange={(e) => { setWfCountry(e.target.value); setWfState(""); setWfDistrict(""); setWfTaluka(""); setWfVillage(""); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">બધા દેશ</option>
                  {masters.countries.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              )}
              {!locPrefs.hideState && (
                <select value={wfState} onChange={(e) => { setWfState(e.target.value); setWfDistrict(""); setWfTaluka(""); setWfVillage(""); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">બધા રાજ્ય</option>
                  {masters.states.filter((s) => !wfCountry || !s.country?.name || s.country.name === wfCountry).map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                </select>
              )}
              {!locPrefs.hideDistrict && (
                <select value={wfDistrict} onChange={(e) => { setWfDistrict(e.target.value); setWfTaluka(""); setWfVillage(""); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">બધા જિલ્લા</option>
                  {masters.districts.filter((d) => !wfState || !d.state?.name || d.state.name === wfState).map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                </select>
              )}
              {!locPrefs.hideTaluka && (
                <select value={wfTaluka} onChange={(e) => { setWfTaluka(e.target.value); setWfVillage(""); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">બધા તાલુકા</option>
                  {masters.talukas.filter((t) => !wfDistrict || !t.district?.name || t.district.name === wfDistrict).map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                </select>
              )}
              <select value={wfVillage} onChange={(e) => setWfVillage(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધા ગામ</option>
                {masters.villages.filter((v) => !wfTaluka || v.taluka === wfTaluka).map((v) => <option key={v.id} value={v.name}>{v.name}</option>)}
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
              <button
                type="button"
                onClick={() => {
                  setWfFarmer(""); setWfCountry(""); setWfState(""); setWfDistrict(""); setWfTaluka(""); setWfVillage("");
                  setWfCrop(""); setWfStatus(""); setWfStaff(""); setWfMachine("");
                }}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                ફિલ્ટર ક્લિયર
              </button>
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
                        <div className="text-xs text-slate-500">{formatLocLine(w)} {w.farmerPhone ? `• ${w.farmerPhone}` : ""}</div>
                      </td>
                      <td className="p-3">{String(w.cropName)} • {(w.machine as { name?: string })?.name || "-"}</td>
                      <td className="p-3">{String(w.vigha)} × ₹{String(w.rate)}</td>
                      <td className="p-3">
                        <span className="font-bold">₹{String(w.totalAmount)}</span> |{" "}
                        <span className="text-emerald-700">₹{String(w.paidAmount)}</span> |{" "}
                        <span className="text-red-600 font-bold">બાકી ₹{String(w.pendingAmount)}</span>
                      </td>
                      <td className="p-3">
                        <div className="grid grid-cols-2 gap-1.5 min-w-[140px]">
                          {editRequests.some((er) => er.entryType === "work" && er.entryId === w.id && er.status === "pending") && (
                            <span className="col-span-2 text-center px-2 py-1 rounded-lg bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-bold">
                              ⏳ એપ્રૂવલ બાકી
                            </span>
                          )}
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
                              className="col-span-2 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm min-h-[38px]"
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
                            className="p-2.5 rounded-xl bg-green-100 text-green-700 hover:bg-green-200 flex items-center justify-center min-h-[40px]"
                            title="WhatsApp બિલ"
                          >
                            <MessageCircle className="w-5 h-5" />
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
                            className="p-2.5 rounded-xl bg-amber-100 text-amber-800 hover:bg-amber-200 flex items-center justify-center min-h-[40px]"
                            title={isAdmin ? "એડિટ કરો" : "Edit Request"}
                          >
                            <Edit3 className="w-5 h-5" />
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => deleteEntry("work", String(w.id))}
                              className="col-span-2 p-2.5 rounded-xl bg-red-100 text-red-700 hover:bg-red-200 flex items-center justify-center gap-1 text-xs font-bold min-h-[40px]"
                              title="ડિલીટ (Trash)"
                            >
                              <Trash2 className="w-5 h-5" />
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
                  <button
                    type="button"
                    onClick={() => { setEfCategory(""); setEfNote(""); setEfStaff(""); setEfMachine(""); }}
                    className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold col-span-2 sm:col-span-4 lg:col-span-1"
                  >
                    ફિલ્ટર ક્લિયર
                  </button>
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
                        <div className="grid grid-cols-2 gap-1.5 min-w-[110px]">
                          {editRequests.some((er) => er.entryType === "expense" && er.entryId === ex.id && er.status === "pending") && (
                            <span className="col-span-2 text-center px-2 py-1 rounded-lg bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-bold">
                              ⏳ એપ્રૂવલ બાકી
                            </span>
                          )}
                          <button
                            onClick={() => setEditModal({
                              type: "expense",
                              id: String(ex.id),
                              amount: String(ex.amount),
                              note: String(ex.note || ""),
                            })}
                            className="p-2.5 rounded-xl bg-amber-100 text-amber-800 hover:bg-amber-200 flex items-center justify-center min-h-[40px]"
                            title={isAdmin ? "એડિટ કરો" : "Edit Request"}
                          >
                            <Edit3 className="w-5 h-5" />
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => deleteEntry("expense", String(ex.id))}
                              className="p-2.5 rounded-xl bg-red-100 text-red-700 hover:bg-red-200 flex items-center justify-center min-h-[40px]"
                              title="ડિલીટ (Trash)"
                            >
                              <Trash2 className="w-5 h-5" />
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
            if (bfCountry && String(b.country || "") !== bfCountry) return false;
            if (bfState && String(b.state || "") !== bfState) return false;
            if (bfDistrict && String(b.district || "") !== bfDistrict) return false;
            if (bfTaluka) {
              const vObj = masters.villages.find((v) => v.name === String(b.village));
              if (String(b.taluka || vObj?.taluka || "") !== bfTaluka) return false;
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
                    const headers = ["Date", "Staff", "Farmer", ...getLocExportHeaders(), "Crop", "Vigha", "Machine", "Mobile", "Status"];
                    const rows = filteredBookings.map((b) => [
                      String(b.scheduledDate || b.createdAt).slice(0, 10),
                      String((b.assignedStaff as { name?: string })?.name || ""),
                      String(b.farmerName || ""),
                      ...getLocExportValues(b),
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
                  type="button"
                  onClick={() =>
                    printPdfTable(
                      `બુકિંગ લિસ્ટ (${bfStatus})`,
                      ["તારીખ", "સ્ટાફ", "ખેડૂત", ...getLocExportHeaders(), "પાક", "વીઘા", "મશીન", "મોબાઇલ"],
                      filteredBookings.map((b) => [
                        String(b.scheduledDate || b.createdAt).slice(0, 10),
                        String((b.assignedStaff as { name?: string })?.name || "-"),
                        String(b.farmerName || ""),
                        ...getLocExportValues(b),
                        String(b.cropName || ""),
                        String(b.approxVigha || "-"),
                        String((b.assignedMachine as { name?: string })?.name || "-"),
                        String(b.phone || ""),
                      ])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-black text-white font-bold text-sm shadow"
                >
                  <Download className="w-4 h-4" /> PDF ડાઉનલોડ
                </button>
                <button
                  onClick={() => {
                    setBEditId(null); setBFarmer(""); setBPhone("");
                    setBCountry(locPrefs.defaultCountry || "ભારત");
                    setBState(locPrefs.defaultState || "ગુજરાત");
                    setBDistrict(locPrefs.defaultDistrict || "");
                    setBTaluka(locPrefs.defaultTaluka || "");
                    setBVillage(locPrefs.defaultVillage || "");
                    setBVigha("");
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

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5">
              <input value={bfFarmer} onChange={(e) => setBfFarmer(e.target.value)} placeholder="ખેડૂતનું નામ..." className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              {(isAdmin || user.canViewAll) && (
                <select value={bfStaff} onChange={(e) => setBfStaff(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">બધા સ્ટાફ</option>
                  {masters.staffUsers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              )}
              {!locPrefs.hideCountry && (
                <select value={bfCountry} onChange={(e) => { setBfCountry(e.target.value); setBfState(""); setBfDistrict(""); setBfTaluka(""); setBfVillage(""); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">બધા દેશ</option>
                  {masters.countries.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              )}
              {!locPrefs.hideState && (
                <select value={bfState} onChange={(e) => { setBfState(e.target.value); setBfDistrict(""); setBfTaluka(""); setBfVillage(""); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">બધા રાજ્ય</option>
                  {masters.states.filter((s) => !bfCountry || !s.country?.name || s.country.name === bfCountry).map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                </select>
              )}
              {!locPrefs.hideDistrict && (
                <select value={bfDistrict} onChange={(e) => { setBfDistrict(e.target.value); setBfTaluka(""); setBfVillage(""); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">બધા જિલ્લા</option>
                  {masters.districts.filter((d) => !bfState || !d.state?.name || d.state.name === bfState).map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                </select>
              )}
              {!locPrefs.hideTaluka && (
                <select value={bfTaluka} onChange={(e) => { setBfTaluka(e.target.value); setBfVillage(""); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">બધા તાલુકા</option>
                  {masters.talukas.filter((t) => !bfDistrict || !t.district?.name || t.district.name === bfDistrict).map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                </select>
              )}
              <select value={bfVillage} onChange={(e) => setBfVillage(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધા ગામ</option>
                {masters.villages.filter((v) => !bfTaluka || v.taluka === bfTaluka).map((v) => <option key={v.id} value={v.name}>{v.name}</option>)}
              </select>
              {(isAdmin || user.canViewAll) && (
                <select value={bfMachine} onChange={(e) => setBfMachine(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">બધા મશીન</option>
                  {masters.machines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              )}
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
              <button
                type="button"
                onClick={() => {
                  setBfFarmer(""); setBfStaff(""); setBfCountry(""); setBfState(""); setBfDistrict(""); setBfTaluka(""); setBfVillage(""); setBfMachine("");
                }}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                ફિલ્ટર ક્લિયર
              </button>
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
                        <div className="text-xs text-slate-500">{formatLocLine(b)}</div>
                      </td>
                      <td className="p-3">{String(b.cropName || "ઘઉં")} • {String(b.approxVigha || "-")} વીઘા</td>
                      <td className="p-3">{(b.assignedMachine as { name?: string })?.name || "-"}</td>
                      <td className="p-3 font-bold text-emerald-700">📞 {String(b.phone)}</td>
                      <td className="p-3">
                        <div className="grid grid-cols-2 gap-1.5 min-w-[146px]">
                          <a href={`tel:${b.phone}`} className="px-2.5 py-2 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center gap-1 min-h-[38px]">
                            <PhoneCall className="w-4 h-4" /> કોલ
                          </a>
                          <button
                            onClick={() => {
                              setWFarmer(String(b.farmerName)); setWPhone(String(b.phone));
                              setWVillage(String(b.village)); setWCrop(String(b.cropName || "ઘઉં"));
                              setWBookingId(String(b.id)); setShowWorkModal(true);
                            }}
                            className="px-2.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center min-h-[38px]"
                          >
                            કામ પૂરું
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
                            className="p-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-800 flex items-center justify-center min-h-[40px]"
                            title="બુકિંગ એડિટ કરો"
                          >
                            <Edit3 className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => deleteBooking(String(b.id))}
                            className="p-2.5 rounded-xl bg-red-100 hover:bg-red-200 text-red-700 flex items-center justify-center min-h-[40px]"
                            title="બુકિંગ ડિલીટ કરો"
                          >
                            <Trash2 className="w-5 h-5" />
                          </button>
                          {String(b.status || bfStatus) === "pending" && (
                            <button
                              onClick={() => cancelBooking(String(b.id))}
                              className="col-span-2 px-2.5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold min-h-[38px]"
                            >
                              Cancel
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

        {/* CASH LEDGER TAB */}
        {tab === "ledger" && (() => {
          const filteredLedgerTransfers = transfers.filter((t) => {
            const fromId = String((t.fromUser as { id?: string })?.id || "");
            const toId = String((t.toUser as { id?: string })?.id || "");
            const dStr = String(t.date || t.createdAt || "").slice(0, 10);
            if (lfFromUser && fromId !== lfFromUser) return false;
            if (lfToUser && toId !== lfToUser) return false;
            if (lfStatus && String(t.status || "") !== lfStatus) return false;
            if (lfFromDate && dStr < lfFromDate) return false;
            if (lfToDate && dStr > lfToDate) return false;
            return true;
          });
          const totalFilteredTransferAmt = filteredLedgerTransfers.reduce((sum, t) => sum + Number(t.amount || 0), 0);

          return (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 shadow-sm space-y-4">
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

            <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-extrabold text-lg text-slate-900">
                    રોકડ લેવડ-દેવડની સંપૂર્ણ યાદી ({filteredLedgerTransfers.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    કુલ ટ્રાન્સફર રકમ: <strong className="text-emerald-700">₹{totalFilteredTransferAmt.toLocaleString()}</strong>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const headers = ["તારીખ", "કોણે આપ્યા", "કોને આપ્યા", "રકમ ₹", "નોંધ", "સ્ટેટસ"];
                      const rows = filteredLedgerTransfers.map((t) => [
                        String(t.date || t.createdAt).slice(0, 10),
                        String((t.fromUser as { name?: string })?.name || "-"),
                        String((t.toUser as { name?: string })?.name || "-"),
                        String(t.amount || 0),
                        String(t.note || ""),
                        String(t.status || ""),
                      ]);
                      const csv = [headers, ...rows].map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
                      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = "Cash_Transfers.csv";
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow"
                  >
                    <Download className="w-4 h-4" /> CSV ડાઉનલોડ
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      printPdfTable(
                        "રોકડ લેવડ-દેવડની યાદી",
                        ["તારીખ", "કોણે આપ્યા", "કોને આપ્યા", "રકમ ₹", "નોંધ", "સ્ટેટસ"],
                        filteredLedgerTransfers.map((t) => [
                          String(t.date || t.createdAt).slice(0, 10),
                          String((t.fromUser as { name?: string })?.name || "-"),
                          String((t.toUser as { name?: string })?.name || "-"),
                          `₹${t.amount}`,
                          String(t.note || "-"),
                          t.status === "approved" ? "મંજૂર" : t.status === "rejected" ? "રદ" : "બાકી",
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-black text-white font-bold text-sm shadow"
                  >
                    <Download className="w-4 h-4" /> PDF ડાઉનલોડ
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                <select value={lfFromUser} onChange={(e) => setLfFromUser(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">કોણે આપ્યા (બધા)</option>
                  {masters.staffUsers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <select value={lfToUser} onChange={(e) => setLfToUser(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">કોને આપ્યા (બધા)</option>
                  {masters.staffUsers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                <select value={lfStatus} onChange={(e) => setLfStatus(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">બધા સ્ટેટસ</option>
                  <option value="approved">મંજૂર (Approved)</option>
                  <option value="pending">બાકી (Pending)</option>
                  <option value="rejected">રદ (Rejected)</option>
                </select>
                <input type="date" value={lfFromDate} onChange={(e) => setLfFromDate(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" title="તારીખ થી" />
                <input type="date" value={lfToDate} onChange={(e) => setLfToDate(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 text-sm" title="તારીખ સુધી" />
                <button
                  type="button"
                  onClick={() => { setLfFromUser(""); setLfToUser(""); setLfStatus(""); setLfFromDate(""); setLfToDate(""); }}
                  className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
                >
                  ફિલ્ટર ક્લિયર
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-600">
                    <tr>
                      <th className="p-3">તારીખ</th>
                      <th className="p-3">કોણે આપ્યા</th>
                      <th className="p-3">કોને આપ્યા</th>
                      <th className="p-3">રકમ ₹</th>
                      <th className="p-3">નોંધ</th>
                      <th className="p-3">સ્ટેટસ / એક્શન</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLedgerTransfers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-6 text-center text-slate-400 text-sm">કોઈ રોકડ લેવડ-દેવડ મળી નથી.</td>
                      </tr>
                    ) : (
                      filteredLedgerTransfers.map((t) => {
                        const fromU = t.fromUser as { name?: string };
                        const toU = t.toUser as { id?: string; name?: string };
                        const canApproveThis = isAdmin || (toU?.id === user.id && t.status === "pending");
                        return (
                          <tr key={String(t.id)} className="border-t border-slate-100 hover:bg-slate-50">
                            <td className="p-3 whitespace-nowrap font-medium">{String(t.date || t.createdAt).slice(0, 10)}</td>
                            <td className="p-3 font-bold text-slate-900">{fromU?.name || "-"}</td>
                            <td className="p-3 font-bold text-emerald-800">{toU?.name || "-"}</td>
                            <td className="p-3 font-extrabold text-emerald-700">₹{Number(t.amount || 0).toLocaleString()}</td>
                            <td className="p-3 text-xs text-slate-600">{String(t.note || "-")}</td>
                            <td className="p-3">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                  t.status === "approved"
                                    ? "bg-emerald-100 text-emerald-800"
                                    : t.status === "rejected"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-amber-100 text-amber-800"
                                }`}>
                                  {t.status === "approved" ? "મંજૂર (Approved)" : t.status === "rejected" ? "રદ (Rejected)" : "બાકી (Pending)"}
                                </span>
                                {t.status === "pending" && canApproveThis && (
                                  <>
                                    <button onClick={() => approveTransfer(String(t.id), "approved")} className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">Approve</button>
                                    <button onClick={() => approveTransfer(String(t.id), "rejected")} className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold">Reject</button>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          );
        })()}

        {/* APPROVALS TAB */}
        {tab === "approvals" && (() => {
          const filteredTransfers = transfers
            .filter((t) => {
              if (afStatus !== "all" && String(t.status) !== afStatus) return false;
              if (afStaff) {
                const fromId = (t.fromUser as { id?: string })?.id || "";
                const toId = (t.toUser as { id?: string })?.id || "";
                if (fromId !== afStaff && toId !== afStaff) return false;
              }
              return true;
            })
            .sort((a, b) => (a.status === "pending" ? 0 : 1) - (b.status === "pending" ? 0 : 1));
          const filteredEdits = editRequests
            .filter((r) => {
              if (afStatus !== "all" && String(r.status) !== afStatus) return false;
              if (afStaff && String((r.requestedBy as { id?: string })?.id || "") !== afStaff) return false;
              return true;
            })
            .sort((a, b) => (a.status === "pending" ? 0 : 1) - (b.status === "pending" ? 0 : 1));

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
                const orig = r.entryType === "work"
                  ? works.find((w) => String(w.id) === String(r.entryId))
                  : expenses.find((e) => String(e.id) === String(r.entryId));
                const isPendingReq = r.status === "pending";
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
                        {Object.entries(parsed).map(([k, v]) => {
                          if (v === undefined || v === "") return null;
                          const origVal = orig ? (orig as Record<string, unknown>)[k === "note" ? "notes" : k] ?? (orig as Record<string, unknown>)[k] : undefined;
                          const isChanged = isPendingReq && orig && String(origVal ?? "") !== String(v ?? "");
                          return (
                            <span
                              key={k}
                              className={`px-2 py-0.5 rounded-md border text-[11px] ${
                                isChanged
                                  ? "bg-amber-200 border-amber-400 text-amber-950 font-extrabold ring-1 ring-amber-400"
                                  : "bg-slate-100 border-slate-200 text-slate-700 font-medium"
                              }`}
                            >
                              {isChanged ? "✏️ " : ""}{labels[k] || k}: <strong>{String(v)}</strong>
                            </span>
                          );
                        })}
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
          type StatementRow = {
            uid: string;
            kind: "credit" | "debit" | "transfer";
            date: string;
            staffLabel: string;
            staffIds: string[];
            title: string;
            subtitle: string;
            cropOrCat: string;
            machineName: string;
            machineId: string;
            country: string;
            state: string;
            district: string;
            taluka: string;
            village: string;
            credit: number;
            debit: number;
            pending: number;
            transferAmt: number;
            rawWork?: Record<string, unknown>;
            rawExpense?: Record<string, unknown>;
          };

          const allStatementRows: StatementRow[] = [
            ...works.map((w) => {
              const vObj = masters.villages.find((v) => v.name === String(w.village));
              return {
                uid: `w_${w.id}`,
                kind: "credit" as const,
                date: String(w.date || w.createdAt).slice(0, 10),
                staffLabel: String((w.createdBy as { name?: string })?.name || "-"),
                staffIds: [
                  String((w.createdBy as { id?: string })?.id || ""),
                  String((w.receivedBy as { id?: string })?.id || ""),
                ].filter(Boolean),
                title: String(w.farmerName || ""),
                subtitle: formatLocLine(w),
                cropOrCat: `${String(w.cropName || "")} (${w.vigha}×₹${w.rate})`,
                machineName: String((w.machine as { name?: string })?.name || "-"),
                machineId: String((w.machine as { id?: string })?.id || ""),
                country: String(w.country || ""),
                state: String(w.state || ""),
                district: String(w.district || ""),
                taluka: String(w.taluka || vObj?.taluka || ""),
                village: String(w.village || ""),
                credit: Number(w.paidAmount || 0),
                debit: 0,
                pending: Number(w.pendingAmount || 0),
                transferAmt: 0,
                rawWork: w,
              };
            }),
            ...expenses.map((ex) => ({
              uid: `e_${ex.id}`,
              kind: "debit" as const,
              date: String(ex.date || ex.createdAt).slice(0, 10),
              staffLabel: String((ex.paidBy as { name?: string })?.name || "-"),
              staffIds: [String((ex.paidBy as { id?: string })?.id || "")].filter(Boolean),
              title: String(ex.categoryLabel || "ખર્ચ"),
              subtitle: [
                ex.pumpName ? String(ex.pumpName) : "",
                ex.liters ? `${ex.liters} L` : "",
                (ex.driver as { name?: string })?.name || "",
                ex.note ? String(ex.note) : "",
              ].filter(Boolean).join(" • ") || "-",
              cropOrCat: "ખર્ચ / જાવક",
              machineName: String((ex.machine as { name?: string })?.name || "-"),
              machineId: String((ex.machine as { id?: string })?.id || ""),
              country: "",
              state: "",
              district: "",
              taluka: "",
              village: "",
              credit: 0,
              debit: Number(ex.amount || 0),
              pending: 0,
              transferAmt: 0,
              rawExpense: ex,
            })),
            ...transfers
              .filter((t) => String(t.status) === "approved")
              .map((t) => {
                const fromU = t.fromUser as { id?: string; name?: string };
                const toU = t.toUser as { id?: string; name?: string };
                const amt = Number(t.amount || 0);
                const isCreditForStaff = Boolean(fStaff && toU?.id === fStaff);
                const isDebitForStaff = Boolean(fStaff && fromU?.id === fStaff);
                return {
                  uid: `t_${t.id}`,
                  kind: "transfer" as const,
                  date: String(t.date || t.createdAt).slice(0, 10),
                  staffLabel: `${fromU?.name || "-"} → ${toU?.name || "-"}`,
                  staffIds: [String(fromU?.id || ""), String(toU?.id || "")].filter(Boolean),
                  title: `રોકડ ટ્રાન્સફર: ${fromU?.name || "-"} → ${toU?.name || "-"}`,
                  subtitle: String(t.note || "રોકડ જમા"),
                  cropOrCat: "રોકડ લેવડ-દેવડ",
                  machineName: "-",
                  machineId: "",
                  country: "",
                  state: "",
                  district: "",
                  taluka: "",
                  village: "",
                  credit: isCreditForStaff ? amt : 0,
                  debit: isDebitForStaff ? amt : 0,
                  pending: 0,
                  transferAmt: amt,
                };
              }),
          ];

          const filteredReports = allStatementRows
            .filter((row) => {
              if (fEntryType && row.kind !== fEntryType) return false;
              if (fStaff && !row.staffIds.includes(fStaff)) return false;
              if (fMachine && row.machineId !== fMachine) return false;
              if (fFrom && row.date < fFrom) return false;
              if (fTo && row.date > fTo) return false;
              if (fFarmer) {
                const qTxt = fFarmer.trim().toLowerCase();
                if (!row.title.toLowerCase().includes(qTxt) && !row.subtitle.toLowerCase().includes(qTxt)) return false;
              }
              if (fCountry && row.country !== fCountry) return false;
              if (fState && row.state !== fState) return false;
              if (fDistrict && row.district !== fDistrict) return false;
              if (fTaluka && row.taluka !== fTaluka) return false;
              if (fVillage && row.village !== fVillage) return false;
              if (fCrop && (!row.rawWork || String(row.rawWork.cropName || "") !== fCrop)) return false;
              if (fStatus === "pending" && row.pending <= 0) return false;
              if (fStatus === "paid" && (row.kind !== "credit" || row.pending > 0)) return false;
              return true;
            })
            .sort((a, b) => b.date.localeCompare(a.date));

          const stmtTotalCredit = filteredReports.reduce((s, r) => s + r.credit, 0);
          const stmtTotalDebit = filteredReports.reduce((s, r) => s + r.debit, 0);
          const stmtTotalPending = filteredReports.reduce((s, r) => s + r.pending, 0);

          const PAGE_SIZE = 20;
          const totalPages = Math.max(1, Math.ceil(filteredReports.length / PAGE_SIZE));
          const safePage = Math.min(reportPage, totalPages);
          const pagedRows = filteredReports.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

          return (
          <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-extrabold text-xl text-slate-900 flex items-center gap-2">
                <Filter className="w-5 h-5 text-emerald-700" /> બેંક સ્ટેટમેન્ટ (આવક + જાવક + ટ્રાન્સફર) ({filteredReports.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                <a
                  href={`/api/reports/export?fromDate=${fFrom}&toDate=${fTo}`}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-bold hover:bg-emerald-800"
                >
                  <Download className="w-4 h-4" /> Excel (.xlsx)
                </a>
                <button
                  type="button"
                  onClick={() =>
                    printPdfTable(
                      "બેંક સ્ટેટમેન્ટ (આવક / જાવક)",
                      ["તારીખ", "પ્રકાર", "સ્ટાફ", "વિગત", "પાક / મશીન", "આવક (+₹)", "જાવક (-₹)", "બાકી ₹"],
                      filteredReports.map((r) => [
                        r.date,
                        r.kind === "credit" ? "આવક (+)" : r.kind === "debit" ? "જાવક (-)" : "ટ્રાન્સફર (⇄)",
                        r.staffLabel,
                        `${r.title}${r.subtitle && r.subtitle !== "-" ? ` (${r.subtitle})` : ""}`,
                        `${r.cropOrCat} • ${r.machineName}`,
                        r.credit > 0 ? `+₹${r.credit}` : r.kind === "transfer" ? `₹${r.transferAmt}` : "-",
                        r.debit > 0 ? `-₹${r.debit}` : "-",
                        r.pending > 0 ? `₹${r.pending}` : "-",
                      ])
                    )
                  }
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 text-white text-sm font-bold hover:bg-black"
                >
                  <Download className="w-4 h-4" /> PDF ડાઉનલોડ
                </button>
              </div>
            </div>

            {/* Bank Statement Credit / Debit Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-xs font-bold text-emerald-800">કુલ આવક (Credit +)</div>
                <div className="text-lg font-extrabold text-emerald-700 mt-0.5">+₹{stmtTotalCredit.toLocaleString()}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200">
                <div className="text-xs font-bold text-red-800">કુલ જાવક / ખર્ચ (Debit -)</div>
                <div className="text-lg font-extrabold text-red-600 mt-0.5">-₹{stmtTotalDebit.toLocaleString()}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                <div className="text-xs font-bold text-amber-800">બાકી ઉઘરાણી (Pending)</div>
                <div className="text-lg font-extrabold text-amber-700 mt-0.5">₹{stmtTotalPending.toLocaleString()}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-bold text-slate-700">ચોખ્ખું બેલેન્સ (Net)</div>
                <div className={`text-lg font-extrabold mt-0.5 ${stmtTotalCredit - stmtTotalDebit >= 0 ? "text-emerald-700" : "text-red-600"}`}>
                  ₹{(stmtTotalCredit - stmtTotalDebit).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
              <input value={fFarmer} onChange={(e) => { setFFarmer(e.target.value); setReportPage(1); }} placeholder="ખેડૂત / વિગત શોધો..." className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <select value={fEntryType} onChange={(e) => { setFEntryType(e.target.value as typeof fEntryType); setReportPage(1); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold">
                <option value="">બધું (આવક + જાવક + ટ્રાન્સફર)</option>
                <option value="credit">ફક્ત આવક (+)</option>
                <option value="debit">ફક્ત જાવક / ખર્ચ (-)</option>
                <option value="transfer">ફક્ત રોકડ ટ્રાન્સફર (⇄)</option>
              </select>
              <select value={fStaff} onChange={(e) => { setFStaff(e.target.value); setReportPage(1); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                <option value="">બધા સ્ટાફ</option>
                {masters.staffUsers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              {!locPrefs.hideCountry && (
                <select value={fCountry} onChange={(e) => { setFCountry(e.target.value); setFState(""); setFDistrict(""); setFTaluka(""); setFVillage(""); setReportPage(1); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">બધા દેશ</option>
                  {masters.countries.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                </select>
              )}
              {!locPrefs.hideState && (
                <select value={fState} onChange={(e) => { setFState(e.target.value); setFDistrict(""); setFTaluka(""); setFVillage(""); setReportPage(1); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">બધા રાજ્ય</option>
                  {masters.states.filter((s) => !fCountry || !s.country?.name || s.country.name === fCountry).map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                </select>
              )}
              {!locPrefs.hideDistrict && (
                <select value={fDistrict} onChange={(e) => { setFDistrict(e.target.value); setFTaluka(""); setFVillage(""); setReportPage(1); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">બધા જિલ્લા</option>
                  {masters.districts.filter((d) => !fState || !d.state?.name || d.state.name === fState).map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                </select>
              )}
              {!locPrefs.hideTaluka && (
                <select value={fTaluka} onChange={(e) => { setFTaluka(e.target.value); setFVillage(""); setReportPage(1); }} className="px-3 py-2 rounded-xl border border-slate-300 text-sm">
                  <option value="">બધા તાલુકા</option>
                  {masters.talukas.filter((t) => !fDistrict || !t.district?.name || t.district.name === fDistrict).map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                </select>
              )}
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
                onClick={() => { setFFarmer(""); setFEntryType(""); setFStaff(""); setFCountry(""); setFState(""); setFDistrict(""); setFTaluka(""); setFVillage(""); setFMachine(""); setFCrop(""); setFStatus(""); setFFrom(""); setFTo(""); setReportPage(1); }}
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
                    <th className="p-3">પ્રકાર</th>
                    <th className="p-3">વિગત (ખેડૂત / ખર્ચ / ટ્રાન્સફર)</th>
                    <th className="p-3">પાક / મશીન</th>
                    <th className="p-3">આવક / જાવક (₹)</th>
                    <th className="p-3">એક્શન</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedRows.map((row) => (
                    <tr
                      key={row.uid}
                      className={`border-t border-slate-100 ${
                        row.kind === "debit"
                          ? "bg-red-50/40 hover:bg-red-50/70"
                          : row.kind === "credit"
                          ? "bg-emerald-50/30 hover:bg-emerald-50/60"
                          : "bg-blue-50/30 hover:bg-blue-50/60"
                      }`}
                    >
                      <td className="p-3 whitespace-nowrap">
                        <div className="font-semibold">{row.date}</div>
                        <div className="text-[11px] text-slate-500">👤 {row.staffLabel}</div>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        {row.kind === "credit" ? (
                          <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-extrabold">+ આવક</span>
                        ) : row.kind === "debit" ? (
                          <span className="px-2.5 py-1 rounded-full bg-red-100 text-red-700 text-[11px] font-extrabold">- જાવક</span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 text-[11px] font-extrabold">⇄ ટ્રાન્સફર</span>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="font-bold text-slate-900">{row.title}</div>
                        <div className="text-xs text-slate-500">{row.subtitle}</div>
                      </td>
                      <td className="p-3 text-xs">{row.cropOrCat} • {row.machineName}</td>
                      <td className="p-3 whitespace-nowrap">
                        {row.kind === "credit" && (
                          <div>
                            <span className="font-extrabold text-emerald-700">+₹{row.credit.toLocaleString()}</span>
                            {row.pending > 0 && (
                              <div className="text-[11px] font-bold text-amber-700">બાકી: ₹{row.pending.toLocaleString()}</div>
                            )}
                          </div>
                        )}
                        {row.kind === "debit" && (
                          <span className="font-extrabold text-red-600">-₹{row.debit.toLocaleString()}</span>
                        )}
                        {row.kind === "transfer" && (
                          <span className={`font-extrabold ${row.debit > 0 ? "text-red-600" : row.credit > 0 ? "text-emerald-700" : "text-blue-700"}`}>
                            {row.debit > 0 ? `-₹${row.debit.toLocaleString()}` : row.credit > 0 ? `+₹${row.credit.toLocaleString()}` : `₹${row.transferAmt.toLocaleString()}`}
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="grid grid-cols-2 gap-1.5 min-w-[120px]">
                          {row.rawWork && Number(row.rawWork.pendingAmount) > 0 && (
                            <button
                              onClick={() => {
                                const w = row.rawWork!;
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
                              className="col-span-2 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold min-h-[38px]"
                            >
                              Mark as Paid
                            </button>
                          )}
                          {isAdmin && row.rawWork && (
                            <button onClick={() => deleteEntry("work", String(row.rawWork!.id))} className="col-span-2 p-2.5 rounded-xl bg-red-100 text-red-700 hover:bg-red-200 flex items-center justify-center min-h-[40px]" title="ડિલીટ">
                              <Trash2 className="w-5 h-5" />
                            </button>
                          )}
                          {isAdmin && row.rawExpense && (
                            <button onClick={() => deleteEntry("expense", String(row.rawExpense!.id))} className="col-span-2 p-2.5 rounded-xl bg-red-100 text-red-700 hover:bg-red-200 flex items-center justify-center min-h-[40px]" title="ડિલીટ">
                              <Trash2 className="w-5 h-5" />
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
            <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-bold text-xl text-slate-900 flex items-center gap-2"><Users className="w-5 h-5 text-emerald-700" /> સ્ટાફ અને યુઝર લિસ્ટ ({usersList.length})</h2>
                <button
                  onClick={() => {
                    setUEditId(null);
                    setUName(""); setUPhone(""); setUEmail(""); setUPassword(""); setUPin(""); setUMachine(""); setUViewAll(false);
                    setURole("staff");
                    setUCompanyId(selectedCompanyId || String(companies[0]?.id || "") || user.companyId);
                    setShowUserModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-bold"
                >
                  <Plus className="w-4 h-4" /> નવો સ્ટાફ / યુઝર ઉમેરો
                </button>
              </div>

              <div className="space-y-2.5">
                {usersList.map((u) => (
                  <div key={String(u.id)} className="p-3.5 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
                    <div>
                      <div className="font-bold text-sm flex flex-wrap items-center gap-1.5">
                        <span>{String(u.name)} ({String(u.role)})</span>
                        {u.isActive === false && (
                          <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">બંધ (Inactive)</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">
                        {String(u.phone)}
                        {u.canViewAll ? " • View All (Read-Only)" : ""}
                        {user.role === "super_admin" && (u.company as { companyName?: string })?.companyName ? ` • 🏢 ${(u.company as { companyName?: string }).companyName}` : ""}
                      </div>
                    </div>
                    {u.id !== user.id && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            let parsedMp: Record<string, boolean> = {
                              home: true, bookings: true, work: true, expense: true,
                              ledger: true, approvals: true, reports: true, profile: true,
                            };
                            if (u.menuPermissionsJson) {
                              try { parsedMp = { ...parsedMp, ...JSON.parse(String(u.menuPermissionsJson)) }; } catch {}
                            }
                            let parsedLp = { hideCountry: false, hideState: false, hideDistrict: false, hideTaluka: false };
                            if (u.locationPrefsJson) {
                              try { parsedLp = { ...parsedLp, ...JSON.parse(String(u.locationPrefsJson)) }; } catch {}
                            }
                            setPermModal({
                              userId: String(u.id),
                              name: String(u.name),
                              perms: parsedMp,
                              locHide: {
                                hideCountry: Boolean(parsedLp.hideCountry),
                                hideState: Boolean(parsedLp.hideState),
                                hideDistrict: Boolean(parsedLp.hideDistrict),
                                hideTaluka: Boolean(parsedLp.hideTaluka),
                              },
                            });
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-purple-100 hover:bg-purple-200 text-purple-900 text-xs font-bold"
                          title="મેનુ & મોડ્યુલ પરમિશન"
                        >
                          🔐 મેનુ
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setUEditId(String(u.id));
                            setUName(String(u.name || ""));
                            setUPhone(String(u.phone || ""));
                            setUEmail(String(u.email || ""));
                            setUPassword("");
                            setUPin("");
                            setUMachine(String(u.assignedMachineId || ""));
                            setUViewAll(Boolean(u.canViewAll));
                            setURole(u.role === "admin" ? "admin" : "staff");
                            setUCompanyId(String(u.companyId || selectedCompanyId || user.companyId));
                            setShowUserModal(true);
                          }}
                          className="p-1.5 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-800"
                          title="યુઝર એડિટ કરો"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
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
                            const res = await fetch("/api/users", {
                              method: "PATCH",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ id: u.id, resetPinToDefault: true, forcePinReset: true }),
                            });
                            if (res.ok) {
                              showMsg(`${String(u.name)} નો PIN રીસેટ કરીને 1234 કરી દીધો છે! લોગિન પછી નવો PIN સેટ કરી શકશે.`);
                              await loadAll(user);
                            } else {
                              showMsg("PIN રીસેટ કરવામાં ભૂલ આવી.");
                            }
                          })}
                          className="px-3 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold"
                        >
                          PIN Reset
                        </button>
                        {u.isActive === false ? (
                          <button
                            disabled={submitting}
                            onClick={() => runWithLoader(async () => {
                              const res = await fetch("/api/users", {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ id: u.id, isActive: true }),
                              });
                              if (res.ok) {
                                showMsg(`${String(u.name)} નું એકાઉન્ટ ફરી ચાલુ થઈ ગયું!`);
                                await loadAll(user);
                              } else {
                                showMsg("એકાઉન્ટ ચાલુ કરવામાં ભૂલ આવી.");
                              }
                            })}
                            className="px-3 py-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-xs font-bold"
                          >
                            ચાલુ કરો
                          </button>
                        ) : (
                          <button
                            disabled={submitting}
                            onClick={() => setConfirmModal({
                              title: "યુઝર બંધ કરો",
                              message: `શું તમે "${String(u.name)}" નું એકાઉન્ટ બંધ (Deactivate) કરવા માંગો છો?`,
                              confirmLabel: "હા, બંધ કરો",
                              onConfirm: () => runWithLoader(async () => {
                                const res = await fetch("/api/users", {
                                  method: "PATCH",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ id: u.id, isActive: false }),
                                });
                                if (res.ok) {
                                  showMsg(`${String(u.name)} નું એકાઉન્ટ બંધ થઈ ગયું!`);
                                  await loadAll(user);
                                } else {
                                  showMsg("એકાઉન્ટ બંધ કરવામાં ભૂલ આવી.");
                                }
                              }),
                            })}
                            className="px-3 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700 text-xs font-bold"
                          >
                            બંધ કરો
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* 4 Dynamic Masters Full CRUD (Insert, Update, Delete) */}
            <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200 shadow-sm space-y-4">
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
                  { id: "country", label: `દેશ (${masters.countries.length})` },
                  { id: "state", label: `રાજ્ય (${masters.states.length})` },
                  { id: "district", label: `જિલ્લો (${masters.districts.length})` },
                  { id: "taluka", label: `તાલુકો (${masters.talukas.length})` },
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

                {masterSubTab === "country" && masters.countries.map((c) => (
                  <div key={c.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                    <div className="font-bold text-sm">{c.name}</div>
                    <div className="flex gap-1">
                      <button disabled={submitting} onClick={() => { setMEditId(c.id); setMType("country"); setMName(c.name); setMParentName(""); setShowMasterModal(true); }} className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800"><Edit3 className="w-4 h-4" /></button>
                      <button disabled={submitting} onClick={() => setConfirmModal({ title: "દેશ ડિલીટ કરો", message: `શું "${c.name}" ડિલીટ કરવો છે?`, onConfirm: () => runWithLoader(async () => { await fetch(`/api/masters?type=country&id=${c.id}`, { method: "DELETE" }); showMsg("દેશ ડિલીટ થયો!"); await loadAll(user); }) })} className="p-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}

                {masterSubTab === "state" && masters.states.map((s) => (
                  <div key={s.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{s.name}</div>
                      <div className="text-xs text-slate-500">દેશ: {s.country?.name || "-"}</div>
                    </div>
                    <div className="flex gap-1">
                      <button disabled={submitting} onClick={() => { setMEditId(s.id); setMType("state"); setMName(s.name); setMParentName(s.country?.name || ""); setShowMasterModal(true); }} className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800"><Edit3 className="w-4 h-4" /></button>
                      <button disabled={submitting} onClick={() => setConfirmModal({ title: "રાજ્ય ડિલીટ કરો", message: `શું "${s.name}" ડિલીટ કરવું છે?`, onConfirm: () => runWithLoader(async () => { await fetch(`/api/masters?type=state&id=${s.id}`, { method: "DELETE" }); showMsg("રાજ્ય ડિલીટ થયું!"); await loadAll(user); }) })} className="p-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}

                {masterSubTab === "district" && masters.districts.map((d) => (
                  <div key={d.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{d.name}</div>
                      <div className="text-xs text-slate-500">રાજ્ય: {d.state?.name || "-"}</div>
                    </div>
                    <div className="flex gap-1">
                      <button disabled={submitting} onClick={() => { setMEditId(d.id); setMType("district"); setMName(d.name); setMParentName(d.state?.name || ""); setShowMasterModal(true); }} className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800"><Edit3 className="w-4 h-4" /></button>
                      <button disabled={submitting} onClick={() => setConfirmModal({ title: "જિલ્લો ડિલીટ કરો", message: `શું "${d.name}" ડિલીટ કરવો છે?`, onConfirm: () => runWithLoader(async () => { await fetch(`/api/masters?type=district&id=${d.id}`, { method: "DELETE" }); showMsg("જિલ્લો ડિલીટ થયો!"); await loadAll(user); }) })} className="p-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}

                {masterSubTab === "taluka" && masters.talukas.map((t) => (
                  <div key={t.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{t.name}</div>
                      <div className="text-xs text-slate-500">જિલ્લો: {t.district?.name || "-"} • ગામ: {masters.villages.filter((v) => v.taluka === t.name).length}</div>
                    </div>
                    <div className="flex gap-1">
                      <button disabled={submitting} onClick={() => { setMEditId(t.id); setMType("taluka"); setMName(t.name); setMParentName(t.district?.name || ""); setShowMasterModal(true); }} className="p-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-800"><Edit3 className="w-4 h-4" /></button>
                      <button disabled={submitting} onClick={() => setConfirmModal({ title: "તાલુકો ડિલીટ કરો", message: `શું "${t.name}" તાલુકો ડિલીટ કરવો છે?`, onConfirm: () => runWithLoader(async () => { await fetch(`/api/masters?type=taluka&id=${t.id}`, { method: "DELETE" }); showMsg("તાલુકો ડિલીટ થયો!"); await loadAll(user); }) })} className="p-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700"><Trash2 className="w-4 h-4" /></button>
                    </div>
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
                    if (!/^\d{10}$/.test(cPhone)) {
                      showMsg("મોબાઇલ નંબર બરાબર ૧૦ આંકડાનો હોવો જરૂરી છે.");
                      return;
                    }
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
                  <input required maxLength={10} inputMode="numeric" value={cPhone} onChange={(e) => setCPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="મોબાઇલ (૧૦ આંકડા) *" className="px-3 py-2 rounded-xl border text-sm" />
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

        {/* SUPER ADMIN SETTINGS TAB */}
        {tab === "super_settings" && user.role === "super_admin" && (
          <div className="bg-white rounded-2xl p-6 border border-emerald-200 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-extrabold text-xl text-emerald-950 flex items-center gap-2">
                <Shield className="w-6 h-6 text-emerald-700" /> સુપર એડમિન સેટિંગ્સ
              </h2>
            </div>

            <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-3">
              <button
                onClick={() => setSuperSubTab("sql_export")}
                className={`px-4 py-2 rounded-xl text-sm font-bold border ${
                  superSubTab === "sql_export" ? "bg-emerald-700 text-white border-emerald-700" : "bg-slate-50 text-slate-700 border-slate-200"
                }`}
              >
                ૧. ડેટાબેઝ SQL બેકઅપ (Export)
              </button>
              <button
                onClick={() => setSuperSubTab("other")}
                className={`px-4 py-2 rounded-xl text-sm font-bold border ${
                  superSubTab === "other" ? "bg-emerald-700 text-white border-emerald-700" : "bg-slate-50 text-slate-700 border-slate-200"
                }`}
              >
                ૨. અન્ય SaaS સેટિંગ્સ
              </button>
            </div>

            {superSubTab === "sql_export" && (
              <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-4">
                <div>
                  <h3 className="font-bold text-lg text-emerald-950">સંપૂર્ણ ડેટાબેઝ SQL ફાઈલ ડાઉનલોડ કરો</h3>
                  <p className="text-sm text-slate-600 mt-1">
                    તમામ કંપનીઓ, યુઝર્સ, મશીન, પાક, ગામ, ખેડૂતો, કામની એન્ટ્રીઓ, ખર્ચાઓ, ટ્રાન્સફર અને બુકિંગનો સંપૂર્ણ `.sql` બેકઅપ ડાઉનલોડ કરો.
                  </p>
                </div>
                <a
                  href="/api/super/export-sql"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm shadow"
                >
                  <Download className="w-4 h-4" /> SQL ફાઈલ ડાઉનલોડ કરો (.sql)
                </a>
              </div>
            )}

            {superSubTab === "other" && (
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-600">
                ભવિષ્યના સુપર એડમિન સેટિંગ્સ (દા.ત. SaaS પ્લાન, GPS API કી, નોટિફિકેશન સેટિંગ્સ) અહીં ઉમેરી શકાશે.
              </div>
            )}
          </div>
        )}

        {/* PROFILE / PASSWORD / PIN & DEFAULT LOCATION PREFS TAB */}
        {tab === "profile" && (
          <div className="space-y-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runWithLoader(async () => {
                  const res = await fetch("/api/auth/preferences", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(locPrefs),
                  });
                  if (res.ok) {
                    setWCountry(locPrefs.defaultCountry);
                    setWState(locPrefs.defaultState);
                    setWDistrict(locPrefs.defaultDistrict);
                    setWTaluka(locPrefs.defaultTaluka);
                    setWVillage(locPrefs.defaultVillage);
                    setBCountry(locPrefs.defaultCountry);
                    setBState(locPrefs.defaultState);
                    setBDistrict(locPrefs.defaultDistrict);
                    setBTaluka(locPrefs.defaultTaluka);
                    setBVillage(locPrefs.defaultVillage);
                    setBfCountry(locPrefs.defaultCountry);
                    setBfState(locPrefs.defaultState);
                    setBfDistrict(locPrefs.defaultDistrict);
                    setBfTaluka(locPrefs.defaultTaluka);
                    setBfVillage(locPrefs.defaultVillage);
                    setWfCountry(locPrefs.defaultCountry);
                    setWfState(locPrefs.defaultState);
                    setWfDistrict(locPrefs.defaultDistrict);
                    setWfTaluka(locPrefs.defaultTaluka);
                    setWfVillage(locPrefs.defaultVillage);
                    setFCountry(locPrefs.defaultCountry);
                    setFState(locPrefs.defaultState);
                    setFDistrict(locPrefs.defaultDistrict);
                    setFTaluka(locPrefs.defaultTaluka);
                    setFVillage(locPrefs.defaultVillage);
                    showMsg("ડિફોલ્ટ લોકેશન & Hide સેટિંગ્સ સેવ થઈ ગયા!");
                  }
                });
              }}
              className="bg-white rounded-2xl p-6 border border-emerald-200 shadow-sm space-y-4"
            >
              <div>
                <h2 className="font-bold text-lg text-emerald-950">ડિફોલ્ટ લોકેશન & ફોર્મ/લિસ્ટ Hide સેટિંગ્સ</h2>
                <p className="text-xs text-slate-500">અહીં સેટ કરેલું લોકેશન નવી એન્ટ્રી વખતે ઓટો-સિલેક્ટ થશે; Hide પર Tick કરશો તો તે ફિલ્ડ ફોર્મમાં છુપાઈ જશે.</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <label className="block text-xs font-bold text-slate-700">ડિફોલ્ટ દેશ</label>
                  <select value={locPrefs.defaultCountry} onChange={(e) => setLocPrefs({ ...locPrefs, defaultCountry: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm bg-white">
                    <option value="">-- પસંદ કરો --</option>
                    {masters.countries.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                  </select>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                    <input type="checkbox" checked={locPrefs.hideCountry} onChange={(e) => setLocPrefs({ ...locPrefs, hideCountry: e.target.checked })} />
                    ફોર્મ/લિસ્ટમાં Hide કરો
                  </label>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <label className="block text-xs font-bold text-slate-700">ડિફોલ્ટ રાજ્ય</label>
                  <select value={locPrefs.defaultState} onChange={(e) => setLocPrefs({ ...locPrefs, defaultState: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm bg-white">
                    <option value="">-- પસંદ કરો --</option>
                    {masters.states.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                  </select>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                    <input type="checkbox" checked={locPrefs.hideState} onChange={(e) => setLocPrefs({ ...locPrefs, hideState: e.target.checked })} />
                    ફોર્મ/લિસ્ટમાં Hide કરો
                  </label>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <label className="block text-xs font-bold text-slate-700">ડિફોલ્ટ જિલ્લો</label>
                  <select value={locPrefs.defaultDistrict} onChange={(e) => setLocPrefs({ ...locPrefs, defaultDistrict: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm bg-white">
                    <option value="">-- પસંદ કરો --</option>
                    {masters.districts.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                  </select>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                    <input type="checkbox" checked={locPrefs.hideDistrict} onChange={(e) => setLocPrefs({ ...locPrefs, hideDistrict: e.target.checked })} />
                    ફોર્મ/લિસ્ટમાં Hide કરો
                  </label>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <label className="block text-xs font-bold text-slate-700">ડિફોલ્ટ તાલુકો</label>
                  <select value={locPrefs.defaultTaluka} onChange={(e) => setLocPrefs({ ...locPrefs, defaultTaluka: e.target.value })} className="w-full px-3 py-2 rounded-lg border text-sm bg-white">
                    <option value="">-- પસંદ કરો --</option>
                    {masters.talukas.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                  </select>
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                    <input type="checkbox" checked={locPrefs.hideTaluka} onChange={(e) => setLocPrefs({ ...locPrefs, hideTaluka: e.target.checked })} />
                    ફોર્મ/લિસ્ટમાં Hide કરો
                  </label>
                </div>
              </div>
              <button disabled={submitting} className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm inline-flex items-center gap-2">
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                લોકેશન સેટિંગ્સ સેવ કરો
              </button>
            </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runWithLoader(async () => {
                  const res = await fetch("/api/auth/password/change", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ currentPassword: curPass, newPassword: newPass }),
                  });
                  const d = await res.json().catch(() => ({}));
                  showMsg(res.ok ? (d.message || "પાસવર્ડ અપડેટ થઈ ગયો!") : (d.error || "પાસવર્ડ બદલવામાં ભૂલ આવી."));
                  if (res.ok) { setCurPass(""); setNewPass(""); }
                });
              }}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3"
            >
              <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2"><KeyRound className="w-5 h-5 text-emerald-700" /> પાસવર્ડ બદલો</h2>
              <PasswordInput required value={curPass} onChange={(e) => setCurPass(e.target.value)} placeholder="જૂનો પાસવર્ડ" inputClassName="w-full px-3 py-2.5 rounded-xl border text-sm" />
              <PasswordInput required value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="નવો પાસવર્ડ" inputClassName="w-full px-3 py-2.5 rounded-xl border text-sm" />
              <button disabled={submitting} className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm flex items-center justify-center gap-2">
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? "અપડેટ થાય છે..." : "પાસવર્ડ અપડેટ કરો"}
              </button>
            </form>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!/^\d{4}$/.test(newPin)) {
                  showMsg("કૃપા કરીને બરાબર ૪ આંકડાનો PIN નાખો.");
                  return;
                }
                runWithLoader(async () => {
                  const res = await fetch("/api/auth/pin/setup", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ pin: newPin }),
                  });
                  const d = await res.json().catch(() => ({}));
                  showMsg(res.ok ? "નવો 4-Digit PIN સેટ થઈ ગયો!" : (d.error || "PIN સેટ કરવામાં ભૂલ આવી."));
                  if (res.ok) setNewPin("");
                });
              }}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3"
            >
              <h2 className="font-bold text-lg text-slate-900 flex items-center gap-2"><Settings className="w-5 h-5 text-emerald-700" /> 4-Digit PIN બદલો</h2>
              <PasswordInput required maxLength={4} value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))} placeholder="નવો 4-Digit PIN" inputClassName="w-full px-3 py-2.5 rounded-xl border text-center tracking-widest font-bold text-lg" />
              <button disabled={submitting} className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-sm flex items-center justify-center gap-2">
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? "સેવ થાય છે..." : "નવો PIN સેવ કરો"}
              </button>
            </form>
          </div>
          </div>
        )}
      </main>

      {/* MODAL 1: ADD WORK ENTRY */}
      {showWorkModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form onSubmit={handleWorkSubmit} className="bg-white rounded-2xl p-6 max-w-lg w-full space-y-4 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-xl text-slate-900">નવી કામ / આવકની એન્ટ્રી</h3>
              <button type="button" onClick={() => setShowWorkModal(false)} className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200"><X className="w-5 h-5" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {!locPrefs.hideCountry && (
                <SearchableSelectWithAdd
                  label="દેશ"
                  placeholder="દેશ પસંદ કરો"
                  value={wCountry}
                  options={masters.countries.map((c) => ({ value: c.name, label: c.name }))}
                  onChange={(val) => { setWCountry(val); setWState(""); setWDistrict(""); setWTaluka(""); setWVillage(""); }}
                  onQuickAdd={quickAddCountry}
                  addPlaceholder="નવો દેશ લખો..."
                />
              )}
              {!locPrefs.hideState && (
                <SearchableSelectWithAdd
                  label="રાજ્ય"
                  placeholder="રાજ્ય પસંદ કરો"
                  value={wState}
                  options={wStateOptions}
                  onChange={(val) => { setWState(val); setWDistrict(""); setWTaluka(""); setWVillage(""); }}
                  onQuickAdd={(name) => quickAddState(name, wCountry)}
                  addPlaceholder="નવું રાજ્ય લખો..."
                />
              )}
              {!locPrefs.hideDistrict && (
                <SearchableSelectWithAdd
                  label="જિલ્લો"
                  placeholder="જિલ્લો પસંદ કરો"
                  value={wDistrict}
                  options={wDistrictOptions}
                  onChange={(val) => { setWDistrict(val); setWTaluka(""); setWVillage(""); }}
                  onQuickAdd={(name) => quickAddDistrict(name, wState)}
                  addPlaceholder="નવો જિલ્લો લખો..."
                />
              )}
              {!locPrefs.hideTaluka && (
                <SearchableSelectWithAdd
                  label="તાલુકો"
                  placeholder="તાલુકો પસંદ કરો"
                  value={wTaluka}
                  options={wTalukaOptions}
                  onChange={(val) => { setWTaluka(val); setWVillage(""); }}
                  onQuickAdd={(name) => quickAddTaluka(name, wDistrict)}
                  addPlaceholder="નવો તાલુકો લખો..."
                />
              )}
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
              <input maxLength={10} inputMode="numeric" value={wPhone} onChange={(e) => setWPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="મોબાઇલ નંબર (૧૦ આંકડા)" className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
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
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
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
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (bPhone && !/^\d{10}$/.test(bPhone)) {
                showMsg("મોબાઇલ નંબર બરાબર ૧૦ આંકડાનો હોવો જરૂરી છે.");
                return;
              }
              runWithLoader(async () => {
                const res = await fetch("/api/bookings", {
                  method: bEditId ? "PATCH" : "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    id: bEditId || undefined,
                    farmerName: bFarmer, phone: bPhone,
                    country: bCountry || locPrefs.defaultCountry || null,
                    state: bState || locPrefs.defaultState || null,
                    district: bDistrict || locPrefs.defaultDistrict || null,
                    taluka: bTaluka || locPrefs.defaultTaluka || null,
                    village: bVillage, cropName: bCrop,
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
                } else {
                  const err = await res.json().catch(() => ({}));
                  showMsg(err.error || "બુકિંગ સેવ કરવામાં ભૂલ આવી.");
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
              <input maxLength={10} inputMode="numeric" value={bPhone} onChange={(e) => setBPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="મોબાઇલ નંબર (૧૦ આંકડા)" className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {!locPrefs.hideCountry && (
                <SearchableSelectWithAdd
                  label="દેશ"
                  placeholder="દેશ પસંદ કરો"
                  value={bCountry}
                  options={masters.countries.map((c) => ({ value: c.name, label: c.name }))}
                  onChange={(val) => { setBCountry(val); setBState(""); setBDistrict(""); setBTaluka(""); setBVillage(""); }}
                  onQuickAdd={quickAddCountry}
                  addPlaceholder="નવો દેશ લખો..."
                />
              )}
              {!locPrefs.hideState && (
                <SearchableSelectWithAdd
                  label="રાજ્ય"
                  placeholder="રાજ્ય પસંદ કરો"
                  value={bState}
                  options={bStateOptions}
                  onChange={(val) => { setBState(val); setBDistrict(""); setBTaluka(""); setBVillage(""); }}
                  onQuickAdd={(name) => quickAddState(name, bCountry)}
                  addPlaceholder="નવું રાજ્ય લખો..."
                />
              )}
              {!locPrefs.hideDistrict && (
                <SearchableSelectWithAdd
                  label="જિલ્લો"
                  placeholder="જિલ્લો પસંદ કરો"
                  value={bDistrict}
                  options={bDistrictOptions}
                  onChange={(val) => { setBDistrict(val); setBTaluka(""); setBVillage(""); }}
                  onQuickAdd={(name) => quickAddDistrict(name, bState)}
                  addPlaceholder="નવો જિલ્લો લખો..."
                />
              )}
              {!locPrefs.hideTaluka && (
                <SearchableSelectWithAdd
                  label="તાલુકો"
                  placeholder="તાલુકો પસંદ કરો"
                  value={bTaluka}
                  options={bTalukaOptions}
                  onChange={(val) => { setBTaluka(val); setBVillage(""); }}
                  onQuickAdd={(name) => quickAddTaluka(name, bDistrict)}
                  addPlaceholder="નવો તાલુકો લખો..."
                />
              )}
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
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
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
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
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
                  <input maxLength={10} inputMode="numeric" value={editModal.farmerPhone} onChange={(e) => setEditModal({ ...editModal, farmerPhone: e.target.value.replace(/\D/g, "").slice(0, 10) })} placeholder="મોબાઇલ (૧૦ આંકડા)" className="px-3 py-2 rounded-xl border text-sm" />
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
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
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

      {/* MODAL 7: ADD / EDIT USER */}
      {showUserModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!/^\d{10}$/.test(uPhone)) {
                showMsg("મોબાઇલ નંબર બરાબર ૧૦ આંકડાનો હોવો જરૂરી છે.");
                return;
              }
              runWithLoader(async () => {
                const payload: Record<string, unknown> = {
                  name: uName,
                  phone: uPhone,
                  email: uEmail,
                  assignedMachineId: uMachine || null,
                  canViewAll: uViewAll,
                };
                if (user.role === "super_admin") {
                  payload.role = uRole;
                  payload.companyId = uCompanyId || selectedCompanyId || user.companyId;
                }
                if (uEditId) {
                  payload.id = uEditId;
                  if (uPassword) payload.newPassword = uPassword;
                } else {
                  payload.password = uPassword;
                  payload.pin = uPin;
                }
                const res = await fetch("/api/users", {
                  method: uEditId ? "PATCH" : "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(payload),
                });
                if (res.ok) {
                  setUEditId(null);
                  setUName(""); setUPhone(""); setUEmail(""); setUPassword(""); setUPin(""); setUMachine(""); setUViewAll(false);
                  setShowUserModal(false);
                  showMsg(uEditId ? "યુઝરની માહિતી અપડેટ થઈ!" : "નવો સ્ટાફ / યુઝર ઉમેરાઈ ગયો!");
                  await loadAll(user);
                } else {
                  const errData = await res.json().catch(() => ({}));
                  showMsg(errData.error || "સેવ કરવામાં ભૂલ આવી.");
                }
              });
            }}
            className="bg-white rounded-2xl p-6 max-w-md w-full space-y-3 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-lg text-slate-900">
                {uEditId ? "યુઝર / સ્ટાફ એડિટ કરો" : "નવો સ્ટાફ / યુઝર ઉમેરો"}
              </h3>
              <button type="button" onClick={() => setShowUserModal(false)} className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200"><X className="w-5 h-5" /></button>
            </div>
            {user.role === "super_admin" && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">કંપની *</label>
                  <select
                    required
                    value={uCompanyId}
                    onChange={(e) => setUCompanyId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {companies.map((c) => (
                      <option key={String(c.id)} value={String(c.id)}>{String(c.companyName)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">રોલ (Role) *</label>
                  <select
                    value={uRole}
                    onChange={(e) => setURole(e.target.value as "staff" | "admin")}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="staff">સ્ટાફ (Staff)</option>
                    <option value="admin">એડમિન / માલિક (Admin)</option>
                  </select>
                </div>
              </div>
            )}
            <input required value={uName} onChange={(e) => setUName(e.target.value)} placeholder="નામ *" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            <div className="grid grid-cols-2 gap-3">
              <input required maxLength={10} inputMode="numeric" value={uPhone} onChange={(e) => setUPhone(e.target.value.replace(/\D/g, "").slice(0, 10))} placeholder="મોબાઇલ (૧૦ આંકડા) *" className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              <input type="email" value={uEmail} onChange={(e) => setUEmail(e.target.value)} placeholder="Email (OTP માટે)" className="px-3 py-2 rounded-xl border border-slate-300 text-sm" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <PasswordInput required={!uEditId} value={uPassword} onChange={(e) => setUPassword(e.target.value)} placeholder={uEditId ? "નવો પાસવર્ડ (ખાલી રાખી શકાય)" : "પાસવર્ડ *"} inputClassName="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              {!uEditId && (
                <PasswordInput maxLength={4} value={uPin} onChange={(e) => setUPin(e.target.value.replace(/\D/g, ""))} placeholder="4-Digit PIN" inputClassName="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm" />
              )}
            </div>
            <select value={uMachine} onChange={(e) => setUMachine(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm">
              <option value="">-- સોંપેલ હાર્વેસ્ટર મશીન --</option>
              {masters.machines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
            <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <input type="checkbox" checked={uViewAll} onChange={(e) => setUViewAll(e.target.checked)} />
              સિનિયર સ્ટાફ &apos;View All&apos; (Read-Only)
            </label>
            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => setShowUserModal(false)} className="flex-1 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm">રદ</button>
              <button disabled={submitting} className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm flex items-center justify-center gap-2">
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? "સેવ થાય છે..." : uEditId ? "અપડેટ કરો" : "યુઝર સેવ કરો"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL 8: ADD / EDIT MASTER */}
      {showMasterModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runWithLoader(async () => {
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
                    countryName: mType === "state" ? mParentName : undefined,
                    stateName: mType === "district" ? mParentName : undefined,
                    districtName: mType === "taluka" ? mParentName : undefined,
                    taluka: mType === "village" ? mTaluka : undefined,
                  }),
                });
                if (res.ok) {
                  setMEditId(null); setMName(""); setMExtra(""); setMParentName(""); setMTaluka(""); setShowMasterModal(false);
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
                <option value="country">નવો દેશ (Country)</option>
                <option value="state">નવું રાજ્ય (State)</option>
                <option value="district">નવો જિલ્લો (District)</option>
                <option value="taluka">નવો તાલુકો (Taluka)</option>
                <option value="village">નવું ગામ (Village)</option>
                <option value="driver">નવો ડ્રાઈવર (Driver)</option>
              </select>
            )}
            <input required value={mName} onChange={(e) => setMName(e.target.value)} placeholder="નામ *" className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
            {mType === "state" && (
              <SearchableSelectWithAdd label="દેશ *" placeholder="દેશ પસંદ કરો" value={mParentName} options={masters.countries.map((c) => ({ value: c.name, label: c.name }))} onChange={setMParentName} onQuickAdd={quickAddCountry} addPlaceholder="નવો દેશ..." />
            )}
            {mType === "district" && (
              <SearchableSelectWithAdd label="રાજ્ય *" placeholder="રાજ્ય પસંદ કરો" value={mParentName} options={masters.states.map((s) => ({ value: s.name, label: s.name }))} onChange={setMParentName} onQuickAdd={quickAddState} addPlaceholder="નવું રાજ્ય..." />
            )}
            {mType === "taluka" && (
              <SearchableSelectWithAdd label="જિલ્લો *" placeholder="જિલ્લો પસંદ કરો" value={mParentName} options={masters.districts.map((d) => ({ value: d.name, label: d.name }))} onChange={setMParentName} onQuickAdd={quickAddDistrict} addPlaceholder="નવો જિલ્લો..." />
            )}
            {mType === "village" && (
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
            )}
            {["machine", "crop", "driver"].includes(mType) && (
              <input value={mExtra} onChange={(e) => setMExtra(e.target.value)} placeholder={mType === "crop" ? "વીઘા ભાવ ₹" : mType === "driver" ? "મોબાઇલ નંબર" : "મોડલ / નોંધ"} className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm" />
            )}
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
      {/* MODAL 10: ADMIN NOTIFICATIONS & DETAIL VIEW */}
      {showNotifModal && (
        <div className="fixed inset-0 z-[135] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setShowNotifModal(false)}>
          <div className="bg-white rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 max-w-xl w-full max-h-[88vh] overflow-y-auto shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h3 className="font-extrabold text-lg text-slate-900 flex items-center gap-2">
                <Bell className="w-5 h-5 text-amber-600" />
                {selectedNotif ? "મેસેજ / ફેરફારની વિગત" : `સ્ટાફ નોટિફિકેશન (${unreadNotifs} નવા)`}
              </h3>
              <div className="flex items-center gap-2">
                {!selectedNotif && unreadNotifs > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold hover:bg-emerald-200"
                  >
                    બધા વાંચ્યા
                  </button>
                )}
                {selectedNotif && (
                  <button
                    type="button"
                    onClick={() => setSelectedNotif(null)}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200"
                  >
                    ← પાછા
                  </button>
                )}
                <button type="button" onClick={() => setShowNotifModal(false)} className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {selectedNotif ? (() => {
              let detailObj: Record<string, unknown> = {};
              try { detailObj = JSON.parse(String(selectedNotif.detailJson || "{}")); } catch {}
              const actionTabMap: Record<string, typeof tab> = {
                booking: "bookings",
                work: "work",
                expense: "expense",
                transfer: "approvals",
                edit_request: "approvals",
              };
              const targetTab = actionTabMap[String(selectedNotif.actionType)] || "home";
              return (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
                    <div className="font-extrabold text-base text-slate-900">{String(selectedNotif.title)}</div>
                    <div className="text-xs text-slate-600">
                      👤 {String(selectedNotif.actorName)} • 🕒 {new Date(String(selectedNotif.createdAt)).toLocaleString("en-IN")}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(detailObj).map(([k, v]) => (
                      <div key={k} className="px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-xs">
                        <span className="text-slate-500">{k}:</span> <strong className="text-slate-900">{String(v)}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => { setTab(targetTab); setShowNotifModal(false); }}
                      className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm"
                    >
                      સંબંધિત વિભાગ ખોલો →
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedNotif(null)}
                      className="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm"
                    >
                      OK (ચેક કર્યું)
                    </button>
                  </div>
                </div>
              );
            })() : (
              <div className="space-y-2">
                {notifications.length === 0 ? (
                  <p className="text-center text-sm text-slate-400 py-8">હાલ કોઈ નવું નોટિફિકેશન નથી.</p>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={String(n.id)}
                      type="button"
                      onClick={() => openNotification(n)}
                      className={`w-full text-left p-3.5 rounded-xl border transition flex items-start justify-between gap-2 ${
                        !n.isRead
                          ? "bg-amber-50 border-amber-300 hover:bg-amber-100"
                          : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      <div>
                        <div className="text-sm font-bold text-slate-900">{String(n.title)}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          👤 {String(n.actorName)} • {new Date(String(n.createdAt)).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
                        </div>
                      </div>
                      {!n.isRead ? (
                        <span className="px-2 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-bold shrink-0">નવું</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 text-[10px] font-bold shrink-0">વાંચ્યું</span>
                      )}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 11: STAFF MENU & LOCATION HIDE PERMISSIONS */}
      {permModal && (
        <div className="fixed inset-0 z-[136] bg-black/60 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={() => setPermModal(null)}>
          <div className="bg-white rounded-t-3xl sm:rounded-2xl p-5 sm:p-6 max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-extrabold text-lg text-slate-900">🔐 સ્ટાફ મેનુ & મોડ્યુલ પરમિશન</h3>
                <p className="text-xs text-slate-500">સ્ટાફ: <strong>{permModal.name}</strong> (જે બંધ કરશો તે સ્ટાફને નહીં દેખાય)</p>
              </div>
              <button type="button" onClick={() => setPermModal(null)} className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200"><X className="w-5 h-5" /></button>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-extrabold text-slate-600 uppercase">મેનુ ટેબ્સ (On / Off)</div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: "home", label: "ડેશબોર્ડ" },
                  { key: "bookings", label: "બુકિંગ" },
                  { key: "work", label: "કામની એન્ટ્રી" },
                  { key: "expense", label: "ખર્ચ" },
                  { key: "ledger", label: "રોકડ ખાતું" },
                  { key: "approvals", label: "એપ્રૂવલ" },
                  { key: "reports", label: "રિપોર્ટ્સ (View All)" },
                  { key: "profile", label: "સેટિંગ્સ / PIN" },
                ].map((item) => (
                  <label key={item.key} className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={permModal.perms[item.key] !== false}
                      onChange={(e) =>
                        setPermModal({
                          ...permModal,
                          perms: { ...permModal.perms, [item.key]: e.target.checked },
                        })
                      }
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="text-xs font-extrabold text-slate-600 uppercase">લોકેશન ફિલ્ડ Hide કરો (સ્ટાફ માટે)</div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: "hideCountry", label: "દેશ Hide કરો" },
                  { key: "hideState", label: "રાજ્ય Hide કરો" },
                  { key: "hideDistrict", label: "જિલ્લો Hide કરો" },
                  { key: "hideTaluka", label: "તાલુકો Hide કરો" },
                ].map((item) => (
                  <label key={item.key} className="flex items-center gap-2 p-2.5 rounded-xl border border-amber-200 bg-amber-50/60 text-xs font-bold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean((permModal.locHide as Record<string, boolean>)[item.key])}
                      onChange={(e) =>
                        setPermModal({
                          ...permModal,
                          locHide: { ...permModal.locHide, [item.key]: e.target.checked },
                        })
                      }
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button type="button" onClick={() => setPermModal(null)} className="flex-1 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm">રદ</button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => runWithLoader(async () => {
                  const res = await fetch("/api/users", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      id: permModal.userId,
                      menuPermissions: permModal.perms,
                      locationPrefs: {
                        defaultCountry: "ભારત",
                        defaultState: "ગુજરાત",
                        defaultDistrict: "",
                        defaultTaluka: "",
                        defaultVillage: "",
                        ...permModal.locHide,
                      },
                    }),
                  });
                  if (res.ok) {
                    setPermModal(null);
                    showMsg("સ્ટાફ મેનુ & પરમિશન સેવ થઈ ગઈ!");
                    await loadAll(user);
                  } else {
                    showMsg("સેવ કરવામાં ભૂલ આવી.");
                  }
                })}
                className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm"
              >
                સેવ કરો
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] flex items-center justify-around px-1 py-1.5">
        {canSeeTab("home") && (
        <button
          type="button"
          onClick={() => setTab("home")}
          className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-bold ${tab === "home" ? "text-emerald-700 bg-emerald-50" : "text-slate-500"}`}
        >
          <Home className="w-5 h-5" />
          <span>હોમ</span>
        </button>
        )}
        {canSeeTab("bookings") && (
        <button
          type="button"
          onClick={() => setTab("bookings")}
          className={`relative flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-bold ${tab === "bookings" ? "text-emerald-700 bg-emerald-50" : "text-slate-500"}`}
        >
          <CalendarCheck className="w-5 h-5" />
          <span>બુકિંગ</span>
          {bookings.length > 0 && (
            <span className="absolute top-0.5 right-1 px-1.5 rounded-full bg-amber-500 text-white text-[9px] font-extrabold">{bookings.length}</span>
          )}
        </button>
        )}
        {canSeeTab("work") && (
        <button
          type="button"
          onClick={() => setTab("work")}
          className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-bold ${tab === "work" ? "text-emerald-700 bg-emerald-50" : "text-slate-500"}`}
        >
          <PlusCircle className="w-5 h-5" />
          <span>કામ</span>
        </button>
        )}
        {canSeeTab("expense") && (
        <button
          type="button"
          onClick={() => setTab("expense")}
          className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-bold ${tab === "expense" ? "text-emerald-700 bg-emerald-50" : "text-slate-500"}`}
        >
          <Receipt className="w-5 h-5" />
          <span>ખર્ચ</span>
        </button>
        )}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className={`relative flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-bold ${mobileMenuOpen ? "text-emerald-700 bg-emerald-50" : "text-slate-500"}`}
        >
          <Menu className="w-5 h-5" />
          <span>મેનુ</span>
          {((dashboard?.summary?.pendingTransfersCount || 0) + editRequests.filter((r) => r.status === "pending").length) > 0 && (
            <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-red-500" />
          )}
        </button>
      </nav>

      {/* MOBILE SLIDE-OVER MENU DRAWER */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-[130] bg-black/60 flex justify-end" onClick={() => setMobileMenuOpen(false)}>
          <div className="w-72 max-w-[85vw] bg-white h-full shadow-2xl flex flex-col overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="bg-emerald-900 text-white p-4 flex items-center justify-between">
              <div>
                <div className="font-extrabold text-base">{user.companyName}</div>
                <div className="text-xs text-emerald-200">{user.name}</div>
              </div>
              <button type="button" onClick={() => setMobileMenuOpen(false)} className="p-1.5 rounded-lg bg-emerald-800">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-3 space-y-1 flex-1">
              {[
                ...(canSeeTab("home") ? [{ id: "home", label: "ડેશબોર્ડ", icon: Home }] : []),
                ...(canSeeTab("bookings") ? [{ id: "bookings", label: `બુકિંગ (${bookings.length})`, icon: CalendarCheck }] : []),
                ...(canSeeTab("work") ? [{ id: "work", label: `કામની એન્ટ્રી (${works.length})`, icon: PlusCircle }] : []),
                ...(canSeeTab("expense") ? [{ id: "expense", label: `ખર્ચ (${expenses.length})`, icon: Receipt }] : []),
                ...(canSeeTab("ledger") ? [{ id: "ledger", label: "રોકડ ખાતું", icon: Wallet }] : []),
                ...(canSeeTab("approvals") ? [{ id: "approvals", label: `એપ્રૂવલ (${(dashboard?.summary?.pendingTransfersCount || 0) + editRequests.filter((r) => r.status === "pending").length})`, icon: CheckCircle2 }] : []),
                ...(canSeeTab("reports") ? [{ id: "reports", label: "રિપોર્ટ્સ & ફિલ્ટર", icon: Filter }] : []),
                ...(isAdmin ? [{ id: "masters", label: "માસ્ટર & યુઝર્સ", icon: Users }] : []),
                ...(user.role === "super_admin" ? [{ id: "super_settings", label: "સુપર સેટિંગ્સ", icon: Shield }] : []),
                ...(canSeeTab("profile") ? [{ id: "profile", label: "સેટિંગ્સ / PIN", icon: Settings }] : []),
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => { setTab(item.id as typeof tab); setMobileMenuOpen(false); }}
                    className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-bold text-left ${
                      tab === item.id ? "bg-emerald-700 text-white" : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="p-3 border-t border-slate-200">
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-red-50 text-red-700 font-bold text-sm"
              >
                <LogOut className="w-4 h-4" /> લોગઆઉટ કરો
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
