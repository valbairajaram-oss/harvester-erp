import { prisma } from "./prisma";

export async function createActivityNotification(params: {
  companyId: string;
  actorUserId: string;
  actorName: string;
  actionType: "booking" | "work" | "expense" | "transfer" | "edit_request";
  targetId?: string;
  title: string;
  detail?: Record<string, unknown>;
}) {
  try {
    const expiresAt = new Date(Date.now() + 48 * 60 * 60 * 1000); // Auto-expire after 48 hours
    await prisma.activityNotification.create({
      data: {
        companyId: params.companyId,
        actorUserId: params.actorUserId,
        actorName: params.actorName,
        actionType: params.actionType,
        targetId: params.targetId || null,
        title: params.title,
        detailJson: JSON.stringify(params.detail || {}),
        isRead: false,
        expiresAt,
      },
    });
  } catch (err) {
    console.error("ActivityNotification create error:", err);
  }
}
