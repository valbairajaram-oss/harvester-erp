import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, isAdminRole } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const companyId =
    session.role === "super_admin" && searchParams.get("companyId")
      ? searchParams.get("companyId")!
      : session.companyId;

  const [machines, crops, villages, drivers, farmers, staffUsers] = await Promise.all([
    prisma.machine.findMany({ where: { companyId, isActive: true }, orderBy: { name: "asc" } }),
    prisma.crop.findMany({ where: { companyId, isActive: true }, orderBy: { name: "asc" } }),
    prisma.village.findMany({ where: { companyId, isActive: true }, orderBy: { name: "asc" } }),
    prisma.driver.findMany({
      where: { companyId, isActive: true },
      include: { assignedMachine: { select: { id: true, name: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.farmer.findMany({ where: { companyId }, orderBy: { name: "asc" } }),
    prisma.user.findMany({
      where: {
        companyId,
        isActive: true,
        ...(session.role !== "super_admin" ? { role: { not: "super_admin" } } : {}),
      },
      select: { id: true, name: true, role: true, phone: true, assignedMachineId: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return NextResponse.json({ machines, crops, villages, drivers, farmers, staffUsers });
}

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });
  }

  const body = await req.json();
  const { type, companyId: reqCompanyId, ...data } = body;
  const companyId = session.role === "super_admin" && reqCompanyId ? reqCompanyId : session.companyId;

  // Staff can quick-add villages and crops; Admin/SuperAdmin can add all masters
  if (!isAdminRole(session.role) && !["village", "crop"].includes(type)) {
    return NextResponse.json({ error: "માત્ર Admin જ મશીન અને ડ્રાઈવર ઉમેરી શકે." }, { status: 403 });
  }

  if (type === "machine") {
    const item = await prisma.machine.create({
      data: { companyId, name: String(data.name).trim(), model: data.model || null, numberPlate: data.numberPlate || null },
    });
    return NextResponse.json({ item }, { status: 201 });
  }
  if (type === "crop") {
    const item = await prisma.crop.create({
      data: { companyId, name: String(data.name).trim(), defaultRate: Number(data.defaultRate || 1000) },
    });
    return NextResponse.json({ item }, { status: 201 });
  }
  if (type === "village") {
    const item = await prisma.village.create({
      data: { companyId, name: String(data.name).trim(), taluka: data.taluka || null },
    });
    return NextResponse.json({ item }, { status: 201 });
  }
  if (type === "driver") {
    const item = await prisma.driver.create({
      data: {
        companyId,
        name: String(data.name).trim(),
        phone: data.phone || null,
        assignedMachineId: data.assignedMachineId || null,
      },
    });
    return NextResponse.json({ item }, { status: 201 });
  }

  return NextResponse.json({ error: "અમાન્ય માસ્ટર પ્રકાર." }, { status: 400 });
}

export async function PATCH(req: NextRequest) {
  const session = await getSessionUser();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "પરવાનગી નથી." }, { status: 403 });
  }

  const { type, id, name, model, numberPlate, defaultRate, taluka, phone, assignedMachineId } = await req.json();
  if (!type || !id) return NextResponse.json({ error: "type અને id જરૂરી છે." }, { status: 400 });

  const where = session.role === "super_admin" ? { id } : { id, companyId: session.companyId };
  if (type === "machine") {
    await prisma.machine.updateMany({ where, data: { name, model: model ?? null, numberPlate: numberPlate ?? null } });
  } else if (type === "crop") {
    await prisma.crop.updateMany({ where, data: { name, defaultRate: Number(defaultRate || 1000) } });
  } else if (type === "village") {
    await prisma.village.updateMany({ where, data: { name, taluka: taluka ?? null } });
  } else if (type === "driver") {
    await prisma.driver.updateMany({ where, data: { name, phone: phone ?? null, assignedMachineId: assignedMachineId || null } });
  } else {
    return NextResponse.json({ error: "અમાન્ય પ્રકાર." }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const session = await getSessionUser();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "પરવાનગી નથી." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const id = searchParams.get("id");
  if (!type || !id) return NextResponse.json({ error: "type અને id જરૂરી છે." }, { status: 400 });

  const where = session.role === "super_admin" ? { id } : { id, companyId: session.companyId };
  if (type === "machine") await prisma.machine.updateMany({ where, data: { isActive: false } });
  else if (type === "crop") await prisma.crop.updateMany({ where, data: { isActive: false } });
  else if (type === "village") await prisma.village.updateMany({ where, data: { isActive: false } });
  else if (type === "driver") await prisma.driver.updateMany({ where, data: { isActive: false } });
  else return NextResponse.json({ error: "અમાન્ય પ્રકાર." }, { status: 400 });

  return NextResponse.json({ ok: true });
}
