import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser, isAdminRole } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const session = await getSessionUser();
  if (!session) return NextResponse.json({ error: "લોગિન જરૂરી છે." }, { status: 401 });
  if (!isAdminRole(session.role) && !session.canViewAll) {
    return NextResponse.json({ notifications: [], unreadCount: 0 });
  }

  const { searchParams } = new URL(req.url);
  const companyIdParam = searchParams.get("companyId");
  const companyId = session.role === "super_admin" && companyIdParam ? companyIdParam : session.companyId;
  const now = new Date();

  const notifications = await prisma.activityNotification.findMany({
    where: {
      companyId,
      expiresAt: { gt: now },
    },
    orderBy: [{ isRead: "asc" }, { createdAt: "desc" }],
    take: 30,
  });

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  return NextResponse.json({ notifications, unreadCount });
}

export async function PATCH(req: NextRequest) {
  const session = await getSessionUser();
  if (!session || (!isAdminRole(session.role) && !session.canViewAll)) {
    return NextResponse.json({ error: "પરવાનગી નથી." }, { status: 403 });
  }

  const { id, markAllRead, companyId: bodyCompanyId } = await req.json();
  const targetCompanyId = session.role === "super_admin" && bodyCompanyId ? String(bodyCompanyId) : session.companyId;

  // Read notifications auto-expire 24 hours after being checked
  const readExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

  if (markAllRead) {
    await prisma.activityNotification.updateMany({
      where: { companyId: targetCompanyId, isRead: false },
      data: { isRead: true, expiresAt: readExpiry },
    });
    return NextResponse.json({ ok: true });
  }

  if (!id) {
    return NextResponse.json({ error: "Notification ID જરૂરી છે." }, { status: 400 });
  }

  await prisma.activityNotification.updateMany({
    where: {
      id: String(id),
      ...(session.role === "super_admin" ? {} : { companyId: session.companyId }),
    },
    data: { isRead: true, expiresAt: readExpiry },
  });

  return NextResponse.json({ ok: true });
}
