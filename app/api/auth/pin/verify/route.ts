import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, getSessionUser, signSessionToken, verifySecret } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { phone, pin } = await req.json();
  if (!pin || !/^\d{4}$/.test(String(pin))) {
    return NextResponse.json({ error: "૪ આંકડાનો PIN નાખવો જરૂરી છે." }, { status: 400 });
  }

  let user = null;
  if (phone) {
    user = await prisma.user.findFirst({
      where: { phone: String(phone).trim() },
      include: { company: true },
    });
  } else {
    const session = await getSessionUser();
    if (session) {
      user = await prisma.user.findUnique({
        where: { id: session.id },
        include: { company: true },
      });
    }
  }

  if (!user || !user.isActive || !user.company.isActive) {
    return NextResponse.json({ error: "યુઝર મળ્યો નથી અથવા એકાઉન્ટ બંધ છે." }, { status: 401 });
  }

  if (!user.pinHash) {
    return NextResponse.json({ error: "કૃપા કરીને પહેલા પાસવર્ડથી લોગિન કરીને નવો PIN સેટ કરો." }, { status: 400 });
  }

  const valid = await verifySecret(String(pin), user.pinHash);
  if (!valid) {
    return NextResponse.json({ error: "PIN ખોટો છે." }, { status: 401 });
  }

  const token = await signSessionToken({
    userId: user.id,
    companyId: user.companyId,
    role: user.role as "super_admin" | "admin" | "staff",
    canViewAll: user.canViewAll,
    name: user.name,
    pinVerified: !user.forcePinReset,
  });

  const res = NextResponse.json({
    ok: true,
    forcePinReset: user.forcePinReset,
    user: {
      id: user.id,
      name: user.name,
      role: user.role,
      canViewAll: user.canViewAll,
      companyName: user.company.companyName,
    },
  });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
