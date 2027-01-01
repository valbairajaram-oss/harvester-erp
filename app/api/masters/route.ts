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

  const [machines, crops, countries, states, districts, talukas, villages, drivers, farmers, staffUsers] = await Promise.all([
    prisma.machine.findMany({ where: { companyId, isActive: true }, orderBy: { name: "asc" } }),
    prisma.crop.findMany({ where: { companyId, isActive: true }, orderBy: { name: "asc" } }),
    prisma.country.findMany({ where: { companyId, isActive: true }, orderBy: { name: "asc" } }),
    prisma.state.findMany({
      where: { companyId, isActive: true },
      include: { country: { select: { id: true, name: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.district.findMany({
      where: { companyId, isActive: true },
      include: { state: { select: { id: true, name: true, countryId: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.taluka.findMany({
      where: { companyId, isActive: true },
      include: { district: { select: { id: true, name: true, stateId: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.village.findMany({
      where: { companyId, isActive: true },
      include: { talukaRef: { select: { id: true, name: true, districtId: true } } },
      orderBy: { name: "asc" },
    }),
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

  return NextResponse.json({
    machines,
    crops,
    countries,
    states,
    districts,
    talukas,
    villages,
    drivers,
    farmers,
    staffUsers,
  });
}

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });

  const body = await req.json();
  const { type, companyId: reqCompanyId, ...data } = body;
  const companyId = session.role === "super_admin" && reqCompanyId ? reqCompanyId : session.companyId;

  const quickAllowed = ["country", "state", "district", "taluka", "village", "crop"];
  if (!isAdminRole(session.role) && !quickAllowed.includes(type)) {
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
  if (type === "country") {
    const existing = await prisma.country.findFirst({ where: { companyId, name: String(data.name).trim(), isActive: true } });
    if (existing) return NextResponse.json({ item: existing });
    const item = await prisma.country.create({ data: { companyId, name: String(data.name).trim() } });
    return NextResponse.json({ item }, { status: 201 });
  }
  if (type === "state") {
    let countryId = data.countryId || null;
    if (!countryId && data.countryName) {
      const c = await prisma.country.findFirst({ where: { companyId, name: String(data.countryName).trim(), isActive: true } });
      countryId = c?.id || null;
    }
    const existing = await prisma.state.findFirst({ where: { companyId, name: String(data.name).trim(), isActive: true } });
    if (existing) return NextResponse.json({ item: existing });
    const item = await prisma.state.create({ data: { companyId, countryId, name: String(data.name).trim() } });
    return NextResponse.json({ item }, { status: 201 });
  }
  if (type === "district") {
    let stateId = data.stateId || null;
    if (!stateId && data.stateName) {
      const s = await prisma.state.findFirst({ where: { companyId, name: String(data.stateName).trim(), isActive: true } });
      stateId = s?.id || null;
    }
    const existing = await prisma.district.findFirst({ where: { companyId, name: String(data.name).trim(), isActive: true } });
    if (existing) return NextResponse.json({ item: existing });
    const item = await prisma.district.create({ data: { companyId, stateId, name: String(data.name).trim() } });
    return NextResponse.json({ item }, { status: 201 });
  }
  if (type === "taluka") {
    let districtId = data.districtId || null;
    if (!districtId && data.districtName) {
      const d = await prisma.district.findFirst({ where: { companyId, name: String(data.districtName).trim(), isActive: true } });
      districtId = d?.id || null;
    }
    const existing = await prisma.taluka.findFirst({ where: { companyId, name: String(data.name).trim(), isActive: true } });
    if (existing) return NextResponse.json({ item: existing });
    const item = await prisma.taluka.create({ data: { companyId, districtId, name: String(data.name).trim() } });
    return NextResponse.json({ item }, { status: 201 });
  }
  if (type === "village") {
    let talukaId = data.talukaId || null;
    if (!talukaId && data.taluka) {
      const t = await prisma.taluka.findFirst({ where: { companyId, name: String(data.taluka).trim(), isActive: true } });
      talukaId = t?.id || null;
    }
    const item = await prisma.village.create({
      data: {
        companyId,
        talukaId,
        name: String(data.name).trim(),
        taluka: data.taluka || null,
      },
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

  const body = await req.json();
  const { type, id, name, model, numberPlate, defaultRate, taluka, talukaId, countryId, stateId, districtId, phone, assignedMachineId } = body;
  if (!type || !id) return NextResponse.json({ error: "type અને id જરૂરી છે." }, { status: 400 });

  const where = session.role === "super_admin" ? { id } : { id, companyId: session.companyId };
  if (type === "machine") {
    await prisma.machine.updateMany({ where, data: { name, model: model ?? null, numberPlate: numberPlate ?? null } });
  } else if (type === "crop") {
    await prisma.crop.updateMany({ where, data: { name, defaultRate: Number(defaultRate || 1000) } });
  } else if (type === "country") {
    await prisma.country.updateMany({ where, data: { name } });
  } else if (type === "state") {
    await prisma.state.updateMany({ where, data: { name, countryId: countryId ?? null } });
  } else if (type === "district") {
    await prisma.district.updateMany({ where, data: { name, stateId: stateId ?? null } });
  } else if (type === "taluka") {
    await prisma.taluka.updateMany({ where, data: { name, districtId: districtId ?? null } });
  } else if (type === "village") {
    await prisma.village.updateMany({ where, data: { name, taluka: taluka ?? null, talukaId: talukaId ?? null } });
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
  else if (type === "country") await prisma.country.updateMany({ where, data: { isActive: false } });
  else if (type === "state") await prisma.state.updateMany({ where, data: { isActive: false } });
  else if (type === "district") await prisma.district.updateMany({ where, data: { isActive: false } });
  else if (type === "taluka") await prisma.taluka.updateMany({ where, data: { isActive: false } });
  else if (type === "village") await prisma.village.updateMany({ where, data: { isActive: false } });
  else if (type === "driver") await prisma.driver.updateMany({ where, data: { isActive: false } });
  else return NextResponse.json({ error: "અમાન્ય પ્રકાર." }, { status: 400 });

  return NextResponse.json({ ok: true });
}
