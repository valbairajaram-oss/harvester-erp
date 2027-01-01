import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, isAdminRole } from "@/lib/auth";
import { createActivityNotification } from "@/lib/notifications";

export async function GET(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const companyIdParam = searchParams.get("companyId");
  const onlyMine = searchParams.get("onlyMine") === "true";

  const where: Record<string, unknown> =
    onlyMine
      ? {
          companyId: session.role === "super_admin" && companyIdParam ? companyIdParam : session.companyId,
          OR: [{ fromUserId: session.id }, { toUserId: session.id }],
        }
      : session.role === "super_admin"
      ? companyIdParam
        ? { companyId: companyIdParam }
        : {}
      : session.role === "admin" || session.canViewAll
      ? { companyId: session.companyId }
      : {
          companyId: session.companyId,
          OR: [{ fromUserId: session.id }, { toUserId: session.id }],
        };

  const transfers = await prisma.transfer.findMany({
    where,
    include: {
      fromUser: { select: { id: true, name: true } },
      toUser: { select: { id: true, name: true } },
      approvedBy: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ transfers });
}

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });

  const { toUserId, amount, note, date } = await req.json();
  if (!toUserId || !amount || Number(amount) <= 0) {
    return NextResponse.json({ error: "લેનાર વ્યક્તિ અને માન્ય રકમ નાખો." }, { status: 400 });
  }
  if (toUserId === session.id) {
    return NextResponse.json({ error: "પોતાના જ ખાતામાં ટ્રાન્સફર ન કરી શકાય." }, { status: 400 });
  }

  const transfer = await prisma.transfer.create({
    data: {
      companyId: session.companyId,
      fromUserId: session.id,
      toUserId: String(toUserId),
      amount: Number(amount),
      date: date ? new Date(date) : new Date(),
      status: "pending",
      note: note || null,
    },
  });

  if (session.role === "staff") {
    await createActivityNotification({
      companyId: session.companyId,
      actorUserId: session.id,
      actorName: session.name,
      actionType: "transfer",
      targetId: transfer.id,
      title: `${session.name} એ ₹${transfer.amount} રોકડ જમા રિક્વેસ્ટ મોકલી`,
      detail: {
        રકમ: `₹${transfer.amount}`,
        ...(transfer.note ? { નોંધ: transfer.note } : {}),
      },
    });
  }

  return NextResponse.json({ transfer }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });

  const { id, action } = await req.json();
  if (!id || !["approved", "rejected"].includes(action)) {
    return NextResponse.json({ error: "માન્ય ID અને action જરૂરી છે." }, { status: 400 });
  }

  const transfer = await prisma.transfer.findUnique({ where: { id } });
  if (!transfer) return NextResponse.json({ error: "ટ્રાન્સફર એન્ટ્રી મળી નથી." }, { status: 404 });

  // Only Admin/SuperAdmin or the Receiver (toUserId) can Approve/Reject
  const canApprove =
    isAdminRole(session.role) || (transfer.toUserId === session.id && transfer.companyId === session.companyId);

  if (!canApprove) {
    return NextResponse.json({ error: "માત્ર એડમિન અથવા પૈસા લેનાર જ Approve/Reject કરી શકે." }, { status: 403 });
  }

  if (transfer.status !== "pending") {
    return NextResponse.json({ error: "આ એન્ટ્રી પહેલેથી પ્રોસેસ થઈ ચૂકી છે." }, { status: 400 });
  }

  const updated = await prisma.transfer.update({
    where: { id },
    data: {
      status: action,
      approvedByUserId: session.id,
      approvedAt: new Date(),
    },
  });

  return NextResponse.json({ transfer: updated });
}
