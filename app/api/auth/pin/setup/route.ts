import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, getSessionUser, hashSecret, signSessionToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });
  }

  const { pin } = await req.json();
  if (!pin || !/^\d{4}$/.test(String(pin))) {
    return NextResponse.json({ error: "કૃપા કરીને ૪ આંકડાનો માન્ય PIN નાખો." }, { status: 400 });
  }

  const pinHash = await hashSecret(String(pin));
  await prisma.user.update({
    where: { id: session.id },
    data: { pinHash, forcePinReset: false },
  });

  const token = await signSessionToken({
    userId: session.id,
    companyId: session.companyId,
    role: session.role,
    canViewAll: session.canViewAll,
    name: session.name,
    pinVerified: true,
  });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
