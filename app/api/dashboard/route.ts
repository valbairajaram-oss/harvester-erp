import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const companyId =
    session.role === "super_admin" && searchParams.get("companyId")
      ? searchParams.get("companyId")!
      : session.companyId;
  const onlyMine = searchParams.get("onlyMine") === "true";

  const canSeeAll = !onlyMine && (session.role === "super_admin" || session.role === "admin" || session.canViewAll);

  const [works, expenses, transfers, users, machines, maintenances, pendingBookingsCount] = await Promise.all([
    prisma.workEntry.findMany({
      where: canSeeAll
        ? { companyId }
        : { companyId, OR: [{ createdByUserId: session.id }, { receivedByUserId: session.id }] },
    }),
    prisma.expense.findMany({
      where: canSeeAll ? { companyId } : { companyId, paidByUserId: session.id },
    }),
    prisma.transfer.findMany({
      where: { companyId },
    }),
    prisma.user.findMany({
      where: canSeeAll
        ? { companyId, isActive: true, ...(session.role !== "super_admin" ? { role: { not: "super_admin" } } : {}) }
        : { id: session.id },
      select: { id: true, name: true, role: true },
    }),
    prisma.machine.findMany({
      where: { companyId, isActive: true },
      select: { id: true, name: true },
    }),
    prisma.machineMaintenance.findMany({
      where: { companyId },
      include: { machine: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.bookingTask.count({
      where: { companyId, status: "pending" },
    }),
  ]);

  const totalBilling = works.reduce((acc, w) => acc + w.totalAmount, 0);
  const totalCollected = works.reduce((acc, w) => acc + w.paidAmount, 0);
  const totalPending = works.reduce((acc, w) => acc + w.pendingAmount, 0);
  const totalExpense = expenses.reduce((acc, e) => acc + e.amount, 0);
  const totalDiesel = expenses.filter((e) => e.categoryType === "diesel").reduce((acc, e) => acc + e.amount, 0);

  // Live Cash-in-Hand per user (only counting APPROVED transfers!)
  const cashLedgers = users.map((u) => {
    const collected = works.filter((w) => w.receivedByUserId === u.id).reduce((s, w) => s + w.paidAmount, 0);
    const spent = expenses.filter((e) => e.paidByUserId === u.id).reduce((s, e) => s + e.amount, 0);
    const handedOver = transfers
      .filter((t) => t.fromUserId === u.id && t.status === "approved")
      .reduce((s, t) => s + t.amount, 0);
    const receivedTransfers = transfers
      .filter((t) => t.toUserId === u.id && t.status === "approved")
      .reduce((s, t) => s + t.amount, 0);

    return {
      userId: u.id,
      name: u.name,
      role: u.role,
      collected,
      spent,
      handedOver,
      receivedTransfers,
      cashInHand: collected - spent - handedOver + receivedTransfers,
    };
  });

  // Machine-wise Income vs Diesel/Expense
  const machineStats = machines.map((m) => {
    const mWorks = works.filter((w) => w.machineId === m.id);
    const mExpenses = expenses.filter((e) => e.machineId === m.id);
    const income = mWorks.reduce((s, w) => s + w.totalAmount, 0);
    const vigha = mWorks.reduce((s, w) => s + w.vigha, 0);
    const diesel = mExpenses.filter((e) => e.categoryType === "diesel").reduce((s, e) => s + e.amount, 0);
    const liters = mExpenses.filter((e) => e.categoryType === "diesel").reduce((s, e) => s + (e.liters || 0), 0);
    const expense = mExpenses.reduce((s, e) => s + e.amount, 0);
    return {
      machineId: m.id,
      name: m.name,
      vigha,
      income,
      diesel,
      liters,
      expense,
      netProfit: income - expense,
    };
  });

  const pendingTransfersCount = transfers.filter(
    (t) => t.status === "pending" && (canSeeAll || t.toUserId === session.id)
  ).length;

  return NextResponse.json({
    summary: {
      totalBilling,
      totalCollected,
      totalPending,
      totalExpense,
      totalDiesel,
      netProfit: totalBilling - totalExpense,
      pendingBookingsCount,
      pendingTransfersCount,
    },
    cashLedgers,
    machineStats,
    maintenances,
  });
}
