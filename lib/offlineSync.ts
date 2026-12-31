"use client";

export interface OfflineItem {
  id: string;
  endpoint: "/api/work-entries" | "/api/expenses";
  payload: Record<string, unknown>;
  createdAt: string;
}

const STORAGE_KEY = "harvester_offline_queue";

export function getOfflineQueue(): OfflineItem[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

export function enqueueOfflineItem(endpoint: OfflineItem["endpoint"], payload: Record<string, unknown>) {
  const queue = getOfflineQueue();
  queue.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    endpoint,
    payload,
    createdAt: new Date().toISOString(),
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(queue));
}

export async function syncOfflineQueue(): Promise<{ synced: number; remaining: number }> {
  const queue = getOfflineQueue();
  if (queue.length === 0 || (typeof navigator !== "undefined" && !navigator.onLine)) {
    return { synced: 0, remaining: queue.length };
  }

  const remaining: OfflineItem[] = [];
  let synced = 0;

  for (const item of queue) {
    try {
      const res = await fetch(item.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.payload),
      });
      if (res.ok) synced++;
      else remaining.push(item);
    } catch {
      remaining.push(item);
    }
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(remaining));
  return { synced, remaining: remaining.length };
}
