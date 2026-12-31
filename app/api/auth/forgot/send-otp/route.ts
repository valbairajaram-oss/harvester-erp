import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendOtpEmail } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  try {
    const { email, purpose = "password" } = await req.json();
    if (!email) {
      return NextResponse.json({ error: "રજીસ્ટર્ડ ઈમેલ નાખવો જરૂરી છે." }, { status: 400 });
    }

    const user = await prisma.user.findFirst({
      where: { email: String(email).trim().toLowerCase(), isActive: true },
    });

    if (!user) {
      return NextResponse.json({ error: "આ ઈમેલ પર કોઈ એકાઉન્ટ મળ્યું નથી." }, { status: 404 });
    }

    const otpCode = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.passwordReset.create({
      data: {
        userId: user.id,
        otpCode,
        purpose: purpose === "pin" ? "pin" : "password",
        expiresAt,
      },
    });

    const mailRes = await sendOtpEmail(user.email!, otpCode, purpose === "pin" ? "pin" : "password");
    return NextResponse.json({
      ok: true,
      message: "તમારા ઈમેલ પર ૬ આંકડાનો OTP મોકલી દેવામાં આવ્યો છે.",
      ...(mailRes.devOtp ? { devOtp: mailRes.devOtp } : {}),
    });
  } catch (err) {
    console.error("Send OTP error:", err);
    return NextResponse.json({ error: "OTP મોકલવામાં ભૂલ આવી." }, { status: 500 });
  }
}
