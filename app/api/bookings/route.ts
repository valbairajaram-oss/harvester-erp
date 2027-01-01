import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { createActivityNotification } from "@/lib/notifications";

export async function GET(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status") || "pending";
  const onlyMine = searchParams.get("onlyMine") === "true";
  const companyId =
    session.role === "super_admin" && searchParams.get("companyId")
      ? searchParams.get("companyId")!
      : session.companyId;

  const where: Record<string, unknown> = {
    companyId,
    status,
  };

  if (onlyMine) {
    where.assignedStaffId = session.id;
  } else if (session.role === "staff" && !session.canViewAll && session.assignedMachineId) {
    where.OR = [
      { assignedMachineId: session.assignedMachineId },
      { assignedStaffId: session.id },
      { assignedMachineId: null },
    ];
  }

  const bookings = await prisma.bookingTask.findMany({
    where,
    include: {
      assignedMachine: { select: { id: true, name: true } },
      assignedStaff: { select: { id: true, name: true } },
    },
    orderBy: { scheduledDate: "asc" },
  });

  return NextResponse.json({ bookings });
}

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });

  const body = await req.json();
  const { farmerName, phone, country, state, district, taluka, village, cropName, approxVigha, scheduledDate, assignedMachineId, assignedStaffId } = body;

  if (!farmerName || !village) {
    return NextResponse.json({ error: "ખેડૂતનું નામ અને ગામ જરૂરી છે." }, { status: 400 });
  }

  const cleanPhone = phone ? String(phone).trim() : "";
  if (cleanPhone && !/^\d{10}$/.test(cleanPhone)) {
    return NextResponse.json({ error: "મોબાઇલ નંબર બરાબર ૧૦ આંકડાનો હોવો જરૂરી છે." }, { status: 400 });
  }

  let farmer = cleanPhone
    ? await prisma.farmer.findFirst({ where: { companyId: session.companyId, phone: cleanPhone } })
    : await prisma.farmer.findFirst({ where: { companyId: session.companyId, name: String(farmerName).trim(), village: String(village).trim() } });
  if (!farmer) {
    farmer = await prisma.farmer.create({
      data: {
        companyId: session.companyId,
        name: String(farmerName).trim(),
        phone: cleanPhone || null,
        village: String(village).trim(),
      },
    });
  }

  const booking = await prisma.bookingTask.create({
    data: {
      companyId: session.companyId,
      farmerId: farmer.id,
      farmerName: String(farmerName).trim(),
      phone: cleanPhone,
      country: country || null,
      state: state || null,
      district: district || null,
      taluka: taluka || null,
      village: String(village).trim(),
      cropName: cropName || "ઘઉં",
      approxVigha: approxVigha ? Number(approxVigha) : null,
      scheduledDate: scheduledDate ? new Date(scheduledDate) : new Date(),
      assignedMachineId: assignedMachineId || session.assignedMachineId || null,
      assignedStaffId: assignedStaffId || session.id,
    },
  });

  if (session.role === "staff") {
    await createActivityNotification({
      companyId: session.companyId,
      actorUserId: session.id,
      actorName: session.name,
      actionType: "booking",
      targetId: booking.id,
      title: `${session.name} એ નવું બુકિંગ ઉમેર્યું (${booking.farmerName})`,
      detail: {
        ખેડૂત: booking.farmerName,
        ગામ: booking.village,
        પાક: booking.cropName || "ઘઉં",
        વીઘા: booking.approxVigha || "-",
        મોબાઇલ: booking.phone || "-",
      },
    });
  }

  return NextResponse.json({ booking }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });

  const { id, status, farmerName, phone, country, state, district, taluka, village, cropName, approxVigha, assignedMachineId, assignedStaffId } = await req.json();
  if (!id) {
    return NextResponse.json({ error: "માન્ય ID જરૂરી છે." }, { status: 400 });
  }
  if (status && !["pending", "completed", "cancelled"].includes(status)) {
    return NextResponse.json({ error: "માન્ય સ્ટેટસ જરૂરી છે." }, { status: 400 });
  }
  const cleanPatchPhone = phone !== undefined ? String(phone).trim() : undefined;
  if (cleanPatchPhone && !/^\d{10}$/.test(cleanPatchPhone)) {
    return NextResponse.json({ error: "મોબાઇલ નંબર બરાબર ૧૦ આંકડાનો હોવો જરૂરી છે." }, { status: 400 });
  }

  await prisma.bookingTask.updateMany({
    where: { id, companyId: session.companyId },
    data: {
      ...(status ? { status } : {}),
      ...(farmerName !== undefined ? { farmerName: String(farmerName).trim() } : {}),
      ...(phone !== undefined ? { phone: String(phone).trim() } : {}),
      ...(country !== undefined ? { country: country || null } : {}),
      ...(state !== undefined ? { state: state || null } : {}),
      ...(district !== undefined ? { district: district || null } : {}),
      ...(taluka !== undefined ? { taluka: taluka || null } : {}),
      ...(village !== undefined ? { village: String(village).trim() } : {}),
      ...(cropName !== undefined ? { cropName } : {}),
      ...(approxVigha !== undefined ? { approxVigha: approxVigha ? Number(approxVigha) : null } : {}),
      ...(assignedMachineId !== undefined ? { assignedMachineId: assignedMachineId || null } : {}),
      ...(assignedStaffId !== undefined ? { assignedStaffId: assignedStaffId || null } : {}),
    },
  });

  if (session.role === "staff") {
    await createActivityNotification({
      companyId: session.companyId,
      actorUserId: session.id,
      actorName: session.name,
      actionType: "booking",
      targetId: id,
      title: status === "cancelled"
        ? `${session.name} એ બુકિંગ રદ કર્યું`
        : `${session.name} એ બુકિંગમાં ફેરફાર કર્યો`,
      detail: {
        ...(farmerName ? { ખેડૂત: farmerName } : {}),
        ...(village ? { ગામ: village } : {}),
        ...(status ? { સ્ટેટસ: status } : {}),
      },
    });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Booking ID જરૂરી છે." }, { status: 400 });

  await prisma.bookingTask.deleteMany({
    where: { id, companyId: session.companyId },
  });

  if (session.role === "staff") {
    await createActivityNotification({
      companyId: session.companyId,
      actorUserId: session.id,
      actorName: session.name,
      actionType: "booking",
      targetId: id,
      title: status === "cancelled"
        ? `${session.name} એ બુકિંગ રદ કર્યું`
        : `${session.name} એ બુકિંગમાં ફેરફાર કર્યો`,
      detail: {
        ...(farmerName ? { ખેડૂત: farmerName } : {}),
        ...(village ? { ગામ: village } : {}),
        ...(status ? { સ્ટેટસ: status } : {}),
      },
    });
  }

  return NextResponse.json({ ok: true });
}
