import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashSecret } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { email, otpCode, purpose = "password", newValue } = await req.json();
    if (!email || !otpCode || !newValue) {
      return NextResponse.json({ error: "બધી વિગતો ભરવી જરૂરી છે." }, { status: 400 });
    }

    if (purpose === "pin" && !/^\d{4}$/.test(String(newValue))) {
      return NextResponse.json({ error: "નવો PIN ૪ આંકડાનો જ હોવો જોઈએ." }, { status: 400 });
    }
    if (purpose === "password" && String(newValue).length < 4) {
      return NextResponse.json({ error: "નવો પાસવર્ડ ઓછામાં ઓછા ૪ અક્ષરનો હોવો જોઈએ." }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: { email: String(email).trim().toLowerCase(), isActive: true },
    });
    if (!user) {
      return NextResponse.json({ error: "યુઝર મળ્યો નથી." }, { status: 404 });
    }

    const reset = await prisma.passwordReset.findFirst({
      where: {
        userId: user.id,
        otpCode: String(otpCode).trim(),
        purpose: purpose === "pin" ? "pin" : "password",
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!reset) {
      return NextResponse.json({ error: "OTP ખોટો છે અથવા સમય પૂરો થઈ ગયો છે." }, { status: 400 });
    }

    const hashed = await hashSecret(String(newValue));
    await prisma.$transaction([
      prisma.passwordReset.update({
        where: { id: reset.id },
        data: { used: true },
      }),
      prisma.user.update({
        where: { id: user.id },
        data:
          purpose === "pin"
            ? { pinHash: hashed, forcePinReset: false }
            : { passwordHash: hashed },
      }),
    ]);

    return NextResponse.json({
      ok: true,
      message: purpose === "pin" ? "નવો 4-Digit PIN સેટ થઈ ગયો!" : "નવો પાસવર્ડ સેટ થઈ ગયો!",
    });
  } catch (err) {
    console.error("Reset error:", err);
    return NextResponse.json({ error: "રીસેટ કરવામાં ભૂલ આવી." }, { status: 500 });
  }
}
