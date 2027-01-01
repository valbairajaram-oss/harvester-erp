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

  const where =
    onlyMine
      ? {
          companyId: session.role === "super_admin" && companyIdParam ? companyIdParam : session.companyId,
          requestedByUserId: session.id,
        }
      : session.role === "super_admin"
      ? companyIdParam
        ? { companyId: companyIdParam }
        : {}
      : isAdminRole(session.role) || session.canViewAll
      ? { companyId: session.companyId }
      : { companyId: session.companyId, requestedByUserId: session.id };

  const requests = await prisma.entryEditRequest.findMany({
    where,
    include: {
      requestedBy: { select: { id: true, name: true } },
      reviewedBy: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ requests });
}

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });

  const { entryType, entryId, proposedChanges, reason } = await req.json();
  if (!["work", "expense"].includes(entryType) || !entryId || !proposedChanges || !reason) {
    return NextResponse.json({ error: "બધી વિગતો અને સુધારાનું કારણ નાખવું જરૂરી છે." }, { status: 400 });
  }

  const request = await prisma.entryEditRequest.create({
    data: {
      companyId: session.companyId,
      entryType,
      entryId: String(entryId),
      requestedByUserId: session.id,
      proposedChangesJson: JSON.stringify(proposedChanges),
      reason: String(reason).trim(),
      status: "pending",
    },
  });

  if (session.role === "staff") {
    await createActivityNotification({
      companyId: session.companyId,
      actorUserId: session.id,
      actorName: session.name,
      actionType: "edit_request",
      targetId: request.id,
      title: `${session.name} એ ${entryType === "work" ? "કામની એન્ટ્રી" : "ખર્ચ એન્ટ્રી"} બદલવા રિક્વેસ્ટ મોકલી`,
      detail: {
        કારણ: String(reason).trim(),
        ...(typeof proposedChanges === "object" ? proposedChanges : {}),
      },
    });
  }

  return NextResponse.json({ request }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSessionUser();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "માત્ર Admin જ Edit Request મંજૂર કરી શકે." }, { status: 403 });
  }

  const { id, action } = await req.json();
  if (!id || !["approved", "rejected"].includes(action)) {
    return NextResponse.json({ error: "માન્ય ID અને action જરૂરી છે." }, { status: 400 });
  }

  const editReq = await prisma.entryEditRequest.findUnique({ where: { id } });
  if (!editReq) return NextResponse.json({ error: "રિક્વેસ્ટ મળી નથી." }, { status: 404 });
  if (session.role !== "super_admin" && editReq.companyId !== session.companyId) {
    return NextResponse.json({ error: "પરવાનગી નથી." }, { status: 403 });
  }
  if (editReq.status !== "pending") {
    return NextResponse.json({ error: "આ રિક્વેસ્ટ પહેલેથી પ્રોસેસ થઈ ચૂકી છે." }, { status: 400 });
  }

  if (action === "rejected") {
    const updated = await prisma.entryEditRequest.update({
      where: { id },
      data: { status: "rejected", reviewedByUserId: session.id, reviewedAt: new Date() },
    });
    return NextResponse.json({ request: updated });
  }

  const changes = JSON.parse(editReq.proposedChangesJson) as Record<string, unknown>;

  await prisma.$transaction(async (tx) => {
    if (editReq.entryType === "work") {
      const work = await tx.workEntry.findUnique({ where: { id: editReq.entryId } });
      if (work) {
        const vigha = changes.vigha !== undefined ? Number(changes.vigha) : work.vigha;
        const rate = changes.rate !== undefined ? Number(changes.rate) : work.rate;
        const totalAmount = vigha * rate;
        const paidAmount = changes.paidAmount !== undefined ? Number(changes.paidAmount) : work.paidAmount;
        const pendingAmount = Math.max(0, totalAmount - paidAmount);
        await tx.workEntry.update({
          where: { id: work.id },
          data: {
            farmerName: changes.farmerName !== undefined ? String(changes.farmerName) : work.farmerName,
            farmerPhone: changes.farmerPhone !== undefined ? String(changes.farmerPhone) : work.farmerPhone,
            village: changes.village !== undefined ? String(changes.village) : work.village,
            cropName: changes.cropName !== undefined ? String(changes.cropName) : work.cropName,
            vigha,
            rate,
            totalAmount,
            paidAmount,
            pendingAmount,
            notes: changes.notes !== undefined ? String(changes.notes) : work.notes,
          },
        });
      }
    } else if (editReq.entryType === "expense") {
      const exp = await tx.expense.findUnique({ where: { id: editReq.entryId } });
      if (exp) {
        await tx.expense.update({
          where: { id: exp.id },
          data: {
            amount: changes.amount !== undefined ? Number(changes.amount) : exp.amount,
            note: changes.note !== undefined ? String(changes.note) : exp.note,
          },
        });
      }
    }

    await tx.entryEditRequest.update({
      where: { id },
      data: { status: "approved", reviewedByUserId: session.id, reviewedAt: new Date() },
    });
  });

  return NextResponse.json({ ok: true });
}
