import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { getSessionUser, isAdminRole } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSessionUser();
  if (!session || (!isAdminRole(session.role) && !session.canViewAll)) {
    return NextResponse.json({ error: "પરવાનગી નથી." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const fromDate = searchParams.get("fromDate");
  const toDate = searchParams.get("toDate");

  const dateWhere: Record<string, Date> = {};
  if (fromDate) dateWhere.gte = new Date(fromDate);
  if (toDate) {
    const end = new Date(toDate);
    end.setHours(23, 59, 59, 999);
    dateWhere.lte = end;
  }

  const [works, expenses, transfers] = await Promise.all([
    prisma.workEntry.findMany({
      where: { companyId: session.companyId, ...(fromDate || toDate ? { date: dateWhere } : {}) },
      include: { machine: true, receivedBy: true },
      orderBy: { date: "asc" },
    }),
    prisma.expense.findMany({
      where: { companyId: session.companyId, ...(fromDate || toDate ? { date: dateWhere } : {}) },
      include: { machine: true, paidBy: true, driver: true },
      orderBy: { date: "asc" },
    }),
    prisma.transfer.findMany({
      where: { companyId: session.companyId, status: "approved" },
      include: { fromUser: true, toUser: true },
      orderBy: { date: "asc" },
    }),
  ]);

  const wb = XLSX.utils.book_new();

  const locPrefs = session.locationPrefs || {
    hideCountry: false,
    hideState: false,
    hideDistrict: false,
    hideTaluka: false,
  };

  const workRows = works.map((w) => ({
    Date: w.date.toISOString().slice(0, 10),
    Pak: w.cropName,
    "Khedut Name": w.farmerName,
    ...(!locPrefs.hideCountry ? { Country: w.country || "" } : {}),
    ...(!locPrefs.hideState ? { State: w.state || "" } : {}),
    ...(!locPrefs.hideDistrict ? { District: w.district || "" } : {}),
    ...(!locPrefs.hideTaluka ? { Taluka: w.taluka || "" } : {}),
    Village: w.village,
    Mobile: w.farmerPhone || "",
    Vigha: w.vigha,
    Rate: w.rate,
    "Total Rs": w.totalAmount,
    "Paid Rs": w.paidAmount,
    "Baki Rs": w.pendingAmount,
    Machine: w.machine?.name || "",
    "Received By": w.receivedBy.name,
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(workRows), "Khedut Avak");

  const expRows = expenses.map((e) => ({
    Date: e.date.toISOString().slice(0, 10),
    Category: e.categoryLabel,
    Amount: e.amount,
    Machine: e.machine?.name || "",
    "Paid By": e.paidBy.name,
    "Pump / Driver": e.pumpName || e.driver?.name || "",
    Liters: e.liters || "",
    BillNo: e.billNumber || "",
    Note: e.note || "",
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(expRows), "Kharch Diesel");

  const transferRows = transfers.map((t) => ({
    Date: t.date.toISOString().slice(0, 10),
    From: t.fromUser.name,
    To: t.toUser.name,
    Amount: t.amount,
    Note: t.note || "",
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(transferRows), "Cash Handover");

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

  return new NextResponse(buf, {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="Harvestor_Hisab_Export.xlsx"',
    },
  });
}
