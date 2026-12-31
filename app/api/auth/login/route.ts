import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, signSessionToken, verifySecret } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { identifier, password } = await req.json();
    if (!identifier || !password) {
      return NextResponse.json({ error: "મોબાઇલ/ઈમેલ અને પાસવર્ડ નાખવો જરૂરી છે." }, { status: 400 });
    }

    const cleanId = String(identifier).trim();
    const user = await prisma.user.findFirst({
      where: {
        OR: [{ phone: cleanId }, { email: cleanId.toLowerCase() }],
      },
      include: { company: true },
    });

    if (!user || !user.isActive || !user.company.isActive) {
      return NextResponse.json({ error: "ખોટો મોબાઇલ નંબર/ઈમેલ અથવા એકાઉન્ટ બંધ છે." }, { status: 401 });
    }

    const valid = await verifySecret(String(password), user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "પાસવર્ડ ખોટો છે." }, { status: 401 });
    }

    const token = await signSessionToken({
      userId: user.id,
      companyId: user.companyId,
      role: user.role as "super_admin" | "admin" | "staff",
      canViewAll: user.canViewAll,
      name: user.name,
      pinVerified: false,
    });

    const res = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        canViewAll: user.canViewAll,
        companyName: user.company.companyName,
        hasPin: Boolean(user.pinHash) && !user.forcePinReset,
        forcePinReset: user.forcePinReset,
      },
    });

    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "લોગિન કરવામાં ભૂલ આવી." }, { status: 500 });
  }
}
