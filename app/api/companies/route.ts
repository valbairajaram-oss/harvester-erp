import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, hashSecret } from "@/lib/auth";

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "super_admin") {
    return NextResponse.json({ error: "માત્ર Super Admin માટે." }, { status: 403 });
  }

  const companies = await prisma.company.findMany({
    include: {
      _count: { select: { users: true, machines: true, workEntries: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ companies });
}

export async function POST(req: NextRequest) {
  const session = await getSessionUser();
  if (!session || session.role !== "super_admin") {
    return NextResponse.json({ error: "માત્ર Super Admin માટે." }, { status: 403 });
  }

  try {
    const { companyName, ownerName, phone, email, adminPassword, subscriptionPlan } = await req.json();
    if (!companyName || !ownerName || !phone || !adminPassword) {
      return NextResponse.json({ error: "કંપની, માલિક, મોબાઇલ અને પાસવર્ડ જરૂરી છે." }, { status: 400 });
    }

    const passwordHash = await hashSecret(String(adminPassword));
    const result = await prisma.$transaction(async (tx) => {
      const company = await tx.company.create({
        data: {
          companyName: String(companyName).trim(),
          ownerName: String(ownerName).trim(),
          phone: String(phone).trim(),
          email: email ? String(email).trim().toLowerCase() : null,
          subscriptionPlan: subscriptionPlan || "pro",
        },
      });
      const admin = await tx.user.create({
        data: {
          companyId: company.id,
          name: String(ownerName).trim(),
          phone: String(phone).trim(),
          email: email ? String(email).trim().toLowerCase() : null,
          passwordHash,
          role: "admin",
          canViewAll: true,
        },
      });
      return { company, admin };
    });

    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json({ error: "કંપની બનાવવામાં ભૂલ આવી (મોબાઇલ/ઈમેલ પહેલેથી હોઈ શકે)." }, { status: 400 });
  }
}
