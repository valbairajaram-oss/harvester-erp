import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, hashSecret, verifySecret } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });
  }

  const { currentPassword, newPassword } = await req.json();
  if (!currentPassword || !newPassword || String(newPassword).length < 4) {
    return NextResponse.json({ error: "જૂનો અને નવો (ઓછામાં ઓછા ૪ અક્ષર) પાસવર્ડ નાખો." }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { id: session.id } });
  if (!user) return NextResponse.json({ error: "યુઝર મળ્યો નથી." }, { status: 404 });

  const valid = await verifySecret(String(currentPassword), user.passwordHash);
  if (!valid) {
    return NextResponse.json({ error: "જૂનો પાસવર્ડ ખોટો છે." }, { status: 400 });
  }

  const passwordHash = await hashSecret(String(newPassword));
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash },
  });

  return NextResponse.json({ ok: true, message: "પાસવર્ડ સફળતાપૂર્વક બદલાઈ ગયો." });
}
