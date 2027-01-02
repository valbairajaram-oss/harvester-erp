import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, isAdminRole } from "@/lib/auth";
import { createActivityNotification } from "@/lib/notifications";

export async function GET(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const fromDate = searchParams.get("fromDate");
  const toDate = searchParams.get("toDate");
  const machineId = searchParams.get("machineId");
  const categoryType = searchParams.get("categoryType");
  const userId = searchParams.get("userId");
  const companyIdParam = searchParams.get("companyId");
  const onlyMine = searchParams.get("onlyMine") === "true";

  const where: Record<string, unknown> = {};
  if (session.role === "super_admin" && !onlyMine) {
    if (companyIdParam) where.companyId = companyIdParam;
  } else {
    where.companyId = session.companyId;
    if (onlyMine || (session.role === "staff" && !session.canViewAll)) {
      where.paidByUserId = session.id;
    }
  }

  if (fromDate || toDate) {
    const dateFilter: Record<string, Date> = {};
    if (fromDate) dateFilter.gte = new Date(fromDate);
    if (toDate) {
      const end = new Date(toDate);
      end.setHours(23, 59, 59, 999);
      dateFilter.lte = end;
    }
    where.date = dateFilter;
  }
  if (machineId) where.machineId = machineId;
  if (categoryType) where.categoryType = categoryType;
  if (userId) where.paidByUserId = userId;

  const expenses = await prisma.expense.findMany({
    where,
    include: {
      machine: { select: { id: true, name: true } },
      paidBy: { select: { id: true, name: true } },
      driver: { select: { id: true, name: true } },
    },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ expenses });
}

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });

  try {
    const body = await req.json();
    const {
      date,
      categoryType,
      categoryLabel,
      amount,
      machineId,
      driverId,
      pumpName,
      liters,
      billNumber,
      receiptPhotoUrl,
      note,
    } = body;

    if (!categoryType || !amount) {
      return NextResponse.json({ error: "ખર્ચની કેટેગરી અને રકમ નાખવી જરૂરી છે." }, { status: 400 });
    }

    const labelMap: Record<string, string> = {
      diesel: "ડીઝલ",
      food: "ખાવા-પીવાનો ખર્ચ",
      driver_advance: "ડ્રાઈવર ઉપાડ",
      spare_parts: "સ્પેર પાર્ટ્સ / રિપેરિંગ",
      other: "અન્ય ખર્ચ",
    };

    const expense = await prisma.expense.create({
      data: {
        companyId: session.companyId,
        date: date ? new Date(date) : new Date(),
        categoryType,
        categoryLabel: categoryLabel || labelMap[categoryType] || "અન્ય ખર્ચ",
        amount: Number(amount),
        machineId: machineId || session.assignedMachineId || null,
        paidByUserId: session.id,
        driverId: driverId || null,
        pumpName: pumpName || null,
        liters: liters ? Number(liters) : null,
        billNumber: billNumber || null,
        receiptPhotoUrl: receiptPhotoUrl || null,
        note: note || null,
      },
    });

    if (session.role === "staff") {
      await createActivityNotification({
        companyId: session.companyId,
        actorUserId: session.id,
        actorName: session.name,
        actionType: "expense",
        targetId: expense.id,
        title: `${session.name} એ નવો ખર્ચ ઉમેર્યો (${expense.categoryLabel} - ₹${expense.amount})`,
        detail: {
          કેટેગરી: expense.categoryLabel,
          રકમ: `₹${expense.amount}`,
          ...(expense.pumpName ? { પંપ: expense.pumpName } : {}),
          ...(expense.liters ? { લિટર: expense.liters } : {}),
          ...(expense.note ? { નોંધ: expense.note } : {}),
        },
      });
    }

    return NextResponse.json({ expense }, { status: 201 });
  } catch (err) {
    console.error("Expense POST error:", err);
    return NextResponse.json({ error: "ખર્ચ એન્ટ્રી સેવ કરવામાં ભૂલ આવી." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getSessionUser();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "માત્ર Admin / Super Admin જ એડિટ કરી શકે." }, { status: 403 });
  }

  const { id, amount, note, pumpName, liters, billNumber } = await req.json();
  if (!id) return NextResponse.json({ error: "Expense ID જરૂરી છે." }, { status: 400 });

  const where = session.role === "super_admin" ? { id } : { id, companyId: session.companyId };
  await prisma.expense.updateMany({
    where,
    data: {
      ...(amount !== undefined ? { amount: Number(amount) } : {}),
      ...(note !== undefined ? { note } : {}),
      ...(pumpName !== undefined ? { pumpName } : {}),
      ...(liters !== undefined ? { liters: liters ? Number(liters) : null } : {}),
      ...(billNumber !== undefined ? { billNumber } : {}),
    },
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const session = await getSessionUser();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "માત્ર Admin / Super Admin જ ડિલીટ કરી શકે." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Expense ID જરૂરી છે." }, { status: 400 });

  const where = session.role === "super_admin" ? { id } : { id, companyId: session.companyId };
  await prisma.expense.deleteMany({ where });
  return NextResponse.json({ ok: true });
}
