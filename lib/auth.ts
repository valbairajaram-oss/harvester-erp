import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "./prisma";

const SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "harvester-erp-super-secret-key-change-in-production"
);

export const SESSION_COOKIE = "harvester_session";

export interface SessionPayload {
  userId: string;
  companyId: string;
  role: "super_admin" | "admin" | "staff";
  canViewAll: boolean;
  name: string;
  pinVerified?: boolean;
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(SECRET);
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET);
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    include: {
      company: {
        select: { id: true, companyName: true, ownerName: true, isActive: true },
      },
      assignedMachine: {
        select: { id: true, name: true },
      },
    },
  });

  if (!user || !user.isActive || !user.company.isActive) return null;

  let locationPrefs = {
    defaultCountry: "ભારત",
    defaultState: "ગુજરાત",
    defaultDistrict: "",
    defaultTaluka: "",
    defaultVillage: "",
    hideCountry: false,
    hideState: false,
    hideDistrict: false,
    hideTaluka: false,
  };
  if (user.locationPrefsJson) {
    try {
      locationPrefs = { ...locationPrefs, ...JSON.parse(user.locationPrefsJson) };
    } catch {}
  }

  let menuPermissions = {
    home: true,
    bookings: true,
    work: true,
    expense: true,
    ledger: true,
    approvals: true,
    reports: true,
    profile: true,
  };
  let menuPermissionsJsonRaw = (user as { menuPermissionsJson?: string | null }).menuPermissionsJson ?? null;
  if (menuPermissionsJsonRaw === null) {
    try {
      const rows = await prisma.$queryRaw<Array<{ menuPermissionsJson: string | null }>>`
        SELECT menuPermissionsJson FROM User WHERE id = ${user.id} LIMIT 1
      `;
      menuPermissionsJsonRaw = rows[0]?.menuPermissionsJson ?? null;
    } catch {}
  }
  if (menuPermissionsJsonRaw) {
    try {
      menuPermissions = { ...menuPermissions, ...JSON.parse(menuPermissionsJsonRaw) };
    } catch {}
  }

  return {
    id: user.id,
    companyId: user.companyId,
    companyName: user.company.companyName,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role as "super_admin" | "admin" | "staff",
    canViewAll: user.canViewAll,
    assignedMachineId: user.assignedMachineId,
    assignedMachineName: user.assignedMachine?.name ?? null,
    hasPin: Boolean(user.pinHash),
    forcePinReset: user.forcePinReset,
    pinVerified: Boolean(payload.pinVerified),
    locationPrefs,
    menuPermissions,
  };
}

export async function hashSecret(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifySecret(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function isAdminRole(role: string): boolean {
  return role === "super_admin" || role === "admin";
}
