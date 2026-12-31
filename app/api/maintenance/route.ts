import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, isAdminRole } from "@/lib/auth";

export async function GET() {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });

  const items = await prisma.machineMaintenance.findMany({
    where: { companyId: session.companyId },
    include: { machine: { select: { id: true, name: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "પરવાનગી નથી." }, { status: 403 });
  }

  const { machineId, serviceType, hourMeter, nextDueHours, nextDueDate, cost, note } = await req.json();
  if (!machineId || !serviceType) {
    return NextResponse.json({ error: "મશીન અને સર્વિસ વિગત જરૂરી છે." }, { status: 400 });
  }

  const item = await prisma.machineMaintenance.create({
    data: {
      companyId: session.companyId,
      machineId,
      serviceType,
      hourMeter: hourMeter ? Number(hourMeter) : null,
      nextDueHours: nextDueHours ? Number(nextDueHours) : null,
      nextDueDate: nextDueDate ? new Date(nextDueDate) : null,
      cost: cost ? Number(cost) : 0,
      note: note || null,
    },
  });

  return NextResponse.json({ item }, { status: 201 });
}
