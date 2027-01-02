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
  const cropName = searchParams.get("cropName");
  const village = searchParams.get("village");
  const userId = searchParams.get("userId");
  const status = searchParams.get("status"); // pending | paid
  const companyIdParam = searchParams.get("companyId");
  const onlyMine = searchParams.get("onlyMine") === "true";

  const where: Record<string, unknown> = {};

  if (session.role === "super_admin" && !onlyMine) {
    if (companyIdParam) where.companyId = companyIdParam;
  } else {
    where.companyId = session.companyId;
    if (onlyMine || (session.role === "staff" && !session.canViewAll)) {
      where.OR = [{ createdByUserId: session.id }, { receivedByUserId: session.id }];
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
  if (cropName) where.cropName = cropName;
  if (village) where.village = village;
  if (userId) where.OR = [{ createdByUserId: userId }, { receivedByUserId: userId }];
  if (status === "pending") where.pendingAmount = { gt: 0 };
  if (status === "paid") where.pendingAmount = { lte: 0 };

  const entries = await prisma.workEntry.findMany({
    where,
    include: {
      machine: { select: { id: true, name: true } },
      createdBy: { select: { id: true, name: true } },
      receivedBy: { select: { id: true, name: true } },
    },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ entries });
}

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });

  try {
    const body = await req.json();
    const {
      date,
      season,
      farmerName,
      farmerPhone,
      country,
      state,
      district,
      taluka,
      village,
      cropId,
      cropName,
      vigha,
      rate,
      paidAmount,
      machineId,
      receivedByUserId,
      bookingId,
      notes,
    } = body;

    if (!farmerName || !village || !cropName || !vigha || !rate) {
      return NextResponse.json({ error: "ખેડૂતનું નામ, ગામ, પાક, વીઘા અને ભાવ જરૂરી છે." }, { status: 400 });
    }

    const totalAmount = Number(vigha) * Number(rate);
    const paid = Number(paidAmount || 0);
    const pendingAmount = Math.max(0, totalAmount - paid);

    // Save or reuse permanent farmer contact for WhatsApp marketing
    let farmer = await prisma.farmer.findFirst({
      where: {
        companyId: session.companyId,
        name: String(farmerName).trim(),
        village: String(village).trim(),
      },
    });

    if (!farmer) {
      farmer = await prisma.farmer.create({
        data: {
          companyId: session.companyId,
          name: String(farmerName).trim(),
          phone: farmerPhone ? String(farmerPhone).trim() : null,
          country: country || null,
          state: state || null,
          district: district || null,
          taluka: taluka || null,
          village: String(village).trim(),
        },
      });
    } else if (farmerPhone && !farmer.phone) {
      await prisma.farmer.update({
        where: { id: farmer.id },
        data: { phone: String(farmerPhone).trim() },
      });
    }

    const entry = await prisma.workEntry.create({
      data: {
        companyId: session.companyId,
        date: date ? new Date(date) : new Date(),
        season: season || "2026-Ghau",
        farmerId: farmer.id,
        farmerName: String(farmerName).trim(),
        farmerPhone: farmerPhone ? String(farmerPhone).trim() : null,
        country: country || null,
        state: state || null,
        district: district || null,
        taluka: taluka || null,
        village: String(village).trim(),
        cropId: cropId || null,
        cropName: String(cropName).trim(),
        vigha: Number(vigha),
        rate: Number(rate),
        totalAmount,
        paidAmount: paid,
        pendingAmount,
        machineId: machineId || session.assignedMachineId || null,
        createdByUserId: session.id,
        receivedByUserId:
          session.role === "staff" && !session.canViewAll
            ? session.id
            : receivedByUserId || session.id,
        notes: notes || null,
      },
    });

    if (bookingId) {
      await prisma.bookingTask.updateMany({
        where: { id: String(bookingId), companyId: session.companyId },
        data: { status: "completed" },
      });
    }

    if (session.role === "staff") {
      await createActivityNotification({
        companyId: session.companyId,
        actorUserId: session.id,
        actorName: session.name,
        actionType: "work",
        targetId: entry.id,
        title: `${session.name} એ નવી કામની એન્ટ્રી ઉમેરી (${entry.farmerName} - ₹${entry.totalAmount})`,
        detail: {
          ખેડૂત: entry.farmerName,
          ગામ: entry.village,
          પાક: entry.cropName,
          વીઘા: entry.vigha,
          કુલ_રકમ: `₹${entry.totalAmount}`,
          મળેલ_રકમ: `₹${entry.paidAmount}`,
          બાકી_રકમ: `₹${entry.pendingAmount}`,
        },
      });
    }

    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    console.error("WorkEntry POST error:", err);
    return NextResponse.json({ error: "કામની એન્ટ્રી સેવ કરવામાં ભૂલ આવી." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });

  const body = await req.json();
  const { id, markPaid, addPaymentAmount, vigha, rate, paidAmount, receivedByUserId, notes } = body;
  if (!id) return NextResponse.json({ error: "Entry ID જરૂરી છે." }, { status: 400 });

  const existing = await prisma.workEntry.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "એન્ટ્રી મળી નથી." }, { status: 404 });
  if (session.role !== "super_admin" && existing.companyId !== session.companyId) {
    return NextResponse.json({ error: "પરવાનગી નથી." }, { status: 403 });
  }

  // Staff AND Admin can record partial or full payment collection on pending entries
  if (markPaid || addPaymentAmount !== undefined) {
    const added = addPaymentAmount !== undefined ? Number(addPaymentAmount) : existing.pendingAmount;
    if (added <= 0) {
      return NextResponse.json({ error: "માન્ય રકમ નાખો." }, { status: 400 });
    }
    const updatedPaid = Math.min(existing.totalAmount, existing.paidAmount + added);
    const updatedPending = Math.max(0, existing.totalAmount - updatedPaid);
    const receiver =
      session.role === "staff" && !session.canViewAll
        ? session.id
        : receivedByUserId || session.id;

    const isDifferentReceiver = existing.paidAmount > 0 && receiver !== existing.receivedByUserId;

    const updated = await prisma.$transaction(async (tx) => {
      const entry = await tx.workEntry.update({
        where: { id },
        data: {
          paidAmount: updatedPaid,
          pendingAmount: updatedPending,
          // Keep original receiver if partial payment was already collected by someone else
          receivedByUserId: isDifferentReceiver ? existing.receivedByUserId : receiver,
        },
      });

      // Credit ONLY the newly collected `added` amount to `receiver` without transferring previous `paidAmount`
      if (isDifferentReceiver) {
        await tx.transfer.create({
          data: {
            companyId: existing.companyId,
            fromUserId: existing.receivedByUserId,
            toUserId: receiver,
            amount: added,
            date: new Date(),
            status: "approved",
            approvedByUserId: session.id,
            approvedAt: new Date(),
            note: `બાકી ઉઘરાણી જમા (${existing.farmerName})`,
          },
        });
      }

      return entry;
    });
    if (session.role === "staff") {
      await createActivityNotification({
        companyId: session.companyId,
        actorUserId: session.id,
        actorName: session.name,
        actionType: "work",
        targetId: updated.id,
        title: `${session.name} એ ₹${added} ઉઘરાણી જમા કરી (${updated.farmerName})`,
        detail: {
          ખેડૂત: updated.farmerName,
          આજે_જમા: `₹${added}`,
          કુલ_મળેલ: `₹${updatedPaid}`,
          હવે_બાકી: `₹${updatedPending}`,
        },
      });
    }

    return NextResponse.json({ entry: updated });
  }

  if (!isAdminRole(session.role)) {
    return NextResponse.json(
      { error: "જૂની એન્ટ્રી બદલવા માટે Admin ની મંજૂરી જરૂરી છે. કૃપા કરીને Edit Request મૂકો." },
      { status: 403 }
    );
  }

  const newVigha = vigha !== undefined ? Number(vigha) : existing.vigha;
  const newRate = rate !== undefined ? Number(rate) : existing.rate;
  const newTotal = newVigha * newRate;
  const newPaid = paidAmount !== undefined ? Number(paidAmount) : existing.paidAmount;
  const newPending = Math.max(0, newTotal - newPaid);

  const updated = await prisma.workEntry.update({
    where: { id },
    data: {
      vigha: newVigha,
      rate: newRate,
      totalAmount: newTotal,
      paidAmount: newPaid,
      pendingAmount: newPending,
      receivedByUserId: receivedByUserId || existing.receivedByUserId,
      notes: notes !== undefined ? notes : existing.notes,
    },
  });

  return NextResponse.json({ entry: updated });
}

export async function DELETE(req: NextRequest) {
  const session = await getSessionUser();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "માત્ર Admin / Super Admin જ એન્ટ્રી ડિલીટ કરી શકે." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Entry ID જરૂરી છે." }, { status: 400 });

  const where = session.role === "super_admin" ? { id } : { id, companyId: session.companyId };
  await prisma.workEntry.deleteMany({ where });
  return NextResponse.json({ ok: true });
}
