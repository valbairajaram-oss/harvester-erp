import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

function sqlVal(v: unknown): string {
  if (v === null || v === undefined) return "NULL";
  if (typeof v === "number") return String(v);
  if (typeof v === "boolean") return v ? "1" : "0";
  if (v instanceof Date) return `'${v.toISOString().slice(0, 19).replace("T", " ")}'`;
  const escaped = String(v).replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n");
  return `'${escaped}'`;
}

async function getCreateTableSql(table: string): Promise<string> {
  try {
    const res = (await prisma.$queryRawUnsafe(`SHOW CREATE TABLE \`${table}\``)) as Array<Record<string, string>>;
    if (res && res[0]) {
      const ddl = res[0]["Create Table"] || Object.values(res[0])[1];
      if (ddl) {
        return ddl.replace(/^CREATE TABLE /i, "CREATE TABLE IF NOT EXISTS ") + ";\n\n";
      }
    }
  } catch (e) {
    console.error(`Failed SHOW CREATE TABLE ${table}:`, e);
  }
  return "";
}

function buildInserts(table: string, rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return `-- ${table}: 0 rows\n\n`;
  const cols = Object.keys(rows[0]);
  const colList = cols.map((c) => `\`${c}\``).join(", ");
  const lines = rows.map(
    (r) => `INSERT IGNORE INTO \`${table}\` (${colList}) VALUES (${cols.map((c) => sqlVal(r[c])).join(", ")});`
  );
  return `-- Table Data: ${table} (${rows.length} rows)\n${lines.join("\n")}\n\n`;
}

export async function GET() {
  const session = await getSessionUser();
  if (!session || session.role !== "super_admin") {
    return NextResponse.json({ error: "માત્ર Super Admin માટે." }, { status: 403 });
  }

  const tables = [
    "Company",
    "Machine",
    "User",
    "PasswordReset",
    "Driver",
    "Crop",
    "Country",
    "State",
    "District",
    "Taluka",
    "Village",
    "Farmer",
    "WorkEntry",
    "Expense",
    "EntryEditRequest",
    "Transfer",
    "BookingTask",
    "MachineMaintenance",
    "GalleryItem",
  ];

  const [
    companies,
    machines,
    users,
    passwordResets,
    drivers,
    crops,
    countries,
    states,
    districts,
    talukas,
    villages,
    farmers,
    workEntries,
    expenses,
    editRequests,
    transfers,
    bookings,
    maintenances,
    galleryItems,
    ...ddls
  ] = await Promise.all([
    prisma.company.findMany(),
    prisma.machine.findMany(),
    prisma.user.findMany(),
    prisma.passwordReset.findMany(),
    prisma.driver.findMany(),
    prisma.crop.findMany(),
    prisma.country.findMany(),
    prisma.state.findMany(),
    prisma.district.findMany(),
    prisma.taluka.findMany(),
    prisma.village.findMany(),
    prisma.farmer.findMany(),
    prisma.workEntry.findMany(),
    prisma.expense.findMany(),
    prisma.entryEditRequest.findMany(),
    prisma.transfer.findMany(),
    prisma.bookingTask.findMany(),
    prisma.machineMaintenance.findMany(),
    prisma.galleryItem.findMany(),
    ...tables.map((t) => getCreateTableSql(t)),
  ]);

  let sql = `-- Harvester ERP Full SQL Backup (Schema + Data)\n-- Generated: ${new Date().toISOString()}\n\nSET FOREIGN_KEY_CHECKS=0;\n\n`;

  const dataMap: Record<string, Record<string, unknown>[]> = {
    Company: companies as unknown as Record<string, unknown>[],
    Machine: machines as unknown as Record<string, unknown>[],
    User: users as unknown as Record<string, unknown>[],
    PasswordReset: passwordResets as unknown as Record<string, unknown>[],
    Driver: drivers as unknown as Record<string, unknown>[],
    Crop: crops as unknown as Record<string, unknown>[],
    Country: countries as unknown as Record<string, unknown>[],
    State: states as unknown as Record<string, unknown>[],
    District: districts as unknown as Record<string, unknown>[],
    Taluka: talukas as unknown as Record<string, unknown>[],
    Village: villages as unknown as Record<string, unknown>[],
    Farmer: farmers as unknown as Record<string, unknown>[],
    WorkEntry: workEntries as unknown as Record<string, unknown>[],
    Expense: expenses as unknown as Record<string, unknown>[],
    EntryEditRequest: editRequests as unknown as Record<string, unknown>[],
    Transfer: transfers as unknown as Record<string, unknown>[],
    BookingTask: bookings as unknown as Record<string, unknown>[],
    MachineMaintenance: maintenances as unknown as Record<string, unknown>[],
    GalleryItem: galleryItems as unknown as Record<string, unknown>[],
  };

  tables.forEach((t, idx) => {
    sql += `-- --------------------------------------------------------\n`;
    sql += `-- Structure for table \`${t}\`\n`;
    sql += `-- --------------------------------------------------------\n`;
    sql += ddls[idx] || "";
    sql += buildInserts(t, dataMap[t] || []);
  });

  sql += `SET FOREIGN_KEY_CHECKS=1;\n`;

  const dateStr = new Date().toISOString().slice(0, 10);
  return new NextResponse(sql, {
    status: 200,
    headers: {
      "Content-Type": "application/sql; charset=utf-8",
      "Content-Disposition": `attachment; filename="harvester_erp_backup_${dateStr}.sql"`,
    },
  });
}
