import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

export async function PATCH(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });

  const prefs = await req.json();
  await prisma.user.update({
    where: { id: session.id },
    data: { locationPrefsJson: JSON.stringify(prefs) },
  });

  return NextResponse.json({ ok: true, locationPrefs: prefs });
}
