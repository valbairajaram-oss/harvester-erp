import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, hashSecret, isAdminRole } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const companyIdParam = searchParams.get("companyId");

  const where =
    session.role === "super_admin"
      ? companyIdParam
        ? { companyId: companyIdParam }
        : {}
      : session.role === "admin" || session.canViewAll
      ? { companyId: session.companyId, role: { not: "super_admin" } }
      : { id: session.id };

  const users = await prisma.user.findMany({
    where,
    select: {
      id: true,
      companyId: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      canViewAll: true,
      assignedMachineId: true,
      assignedMachine: { select: { id: true, name: true } },
      company: { select: { id: true, companyName: true } },
      isActive: true,
      forcePinReset: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ users });
}

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "માત્ર Admin અથવા Super Admin જ યુઝર ઉમેરી શકે છે." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { name, phone, email, password, pin, role, canViewAll, assignedMachineId, companyId } = body;

    if (!name || !phone || !password) {
      return NextResponse.json({ error: "નામ, મોબાઇલ નંબર અને પાસવર્ડ ફરજિયાત છે." }, { status: 400 });
    }

    const targetCompanyId =
      session.role === "super_admin" && companyId ? String(companyId) : session.companyId;
    const targetRole =
      session.role === "super_admin" && role === "admin" ? "admin" : "staff";

    const passwordHash = await hashSecret(String(password));
    const pinHash = pin && /^\d{4}$/.test(String(pin)) ? await hashSecret(String(pin)) : null;

    const user = await prisma.user.create({
      data: {
        companyId: targetCompanyId,
        name: String(name).trim(),
        phone: String(phone).trim(),
        email: email ? String(email).trim().toLowerCase() : null,
        passwordHash,
        pinHash,
        role: targetRole,
        canViewAll: Boolean(canViewAll),
        assignedMachineId: assignedMachineId || null,
      },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        role: true,
        canViewAll: true,
        isActive: true,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error && err.message.includes("Unique")
      ? "આ મોબાઇલ નંબર અથવા ઈમેલ પહેલેથી રજીસ્ટર્ડ છે."
      : "યુઝર ઉમેરવામાં ભૂલ આવી.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getSessionUser();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "પરવાનગી નથી." }, { status: 403 });
  }

  try {
    const body = await req.json();
    const { id, name, phone, email, role, canViewAll, assignedMachineId, isActive, forcePinReset, resetPinToDefault, newPassword, companyId } = body;
    if (!id) return NextResponse.json({ error: "User ID જરૂરી છે." }, { status: 400 });

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: "યુઝર મળ્યો નથી." }, { status: 404 });
    if (session.role !== "super_admin" && (existing.companyId !== session.companyId || existing.role === "super_admin")) {
      return NextResponse.json({ error: "પરવાનગી નથી." }, { status: 403 });
    }

    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData.name = String(name).trim();
    if (phone !== undefined) updateData.phone = String(phone).trim();
    if (email !== undefined) updateData.email = email ? String(email).trim().toLowerCase() : null;
    if (canViewAll !== undefined) updateData.canViewAll = Boolean(canViewAll);
    if (assignedMachineId !== undefined) updateData.assignedMachineId = assignedMachineId || null;
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);
    if (forcePinReset !== undefined) updateData.forcePinReset = Boolean(forcePinReset);
    if (resetPinToDefault) {
      updateData.pinHash = await hashSecret("1234");
      updateData.forcePinReset = true;
    }
    if (session.role === "super_admin" && role && ["admin", "staff"].includes(role)) {
      updateData.role = role;
    }
    if (session.role === "super_admin" && companyId) {
      updateData.companyId = String(companyId);
    }
    if (newPassword && String(newPassword).length >= 4) {
      updateData.passwordHash = await hashSecret(String(newPassword));
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        role: true,
        canViewAll: true,
        isActive: true,
        forcePinReset: true,
      },
    });

    return NextResponse.json({ user: updated });
  } catch {
    return NextResponse.json({ error: "યુઝર અપડેટ કરવામાં ભૂલ આવી." }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getSessionUser();
  if (!session || !isAdminRole(session.role)) {
    return NextResponse.json({ error: "પરવાનગી નથી." }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "User ID જરૂરી છે." }, { status: 400 });
  if (id === session.id) {
    return NextResponse.json({ error: "તમે તમારું પોતાનું એકાઉન્ટ ડિલીટ ન કરી શકો." }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "યુઝર મળ્યો નથી." }, { status: 404 });
  if (session.role !== "super_admin" && (existing.companyId !== session.companyId || existing.role === "super_admin")) {
    return NextResponse.json({ error: "પરવાનગી નથી." }, { status: 403 });
  }

  await prisma.user.update({
    where: { id },
    data: { isActive: false },
  });

  return NextResponse.json({ ok: true, message: "યુઝર ડિએક્ટિવેટ (Soft Delete) થઈ ગયો." });
}
