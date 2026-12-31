import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const existing = await prisma.company.findFirst();
  if (existing) {
    console.log("Database already seeded.");
    return;
  }

  const company = await prisma.company.create({
    data: {
      companyName: "મહાદેવ હાર્વેસ્ટર સર્વિસ",
      ownerName: "અમિતભાઈ મહુડીયા",
      phone: "9876543210",
      email: "amit@harvestererp.com",
      subscriptionPlan: "pro",
    },
  });

  const passwordHash = await bcrypt.hash("123456", 10);
  const pinHash = await bcrypt.hash("1234", 10);

  const superAdmin = await prisma.user.create({
    data: {
      companyId: company.id,
      name: "સુપર એડમિન (SaaS)",
      email: "superadmin@harvestererp.com",
      phone: "9427771464",
      passwordHash,
      pinHash,
      role: "super_admin",
      canViewAll: true,
    },
  });

  const admin = await prisma.user.create({
    data: {
      companyId: company.id,
      name: "અમિતભાઈ (માલિક)",
      email: "amit@harvestererp.com",
      phone: "9876543210",
      passwordHash,
      pinHash,
      role: "admin",
      canViewAll: true,
    },
  });

  const machine1 = await prisma.machine.create({
    data: { companyId: company.id, name: "પ્રીત - ૧ (Preet 987)", model: "Preet 987", numberPlate: "GJ-10-AB-1111" },
  });
  const machine2 = await prisma.machine.create({
    data: { companyId: company.id, name: "વિશાલ - ૧ (Vishal 435)", model: "Vishal 435", numberPlate: "GJ-10-AB-2222" },
  });
  const machine3 = await prisma.machine.create({
    data: { companyId: company.id, name: "સોનાલિકા - ૧", model: "Sonalika Combine", numberPlate: "GJ-10-AB-3333" },
  });
  const machine4 = await prisma.machine.create({
    data: { companyId: company.id, name: "પ્રીત - ૨", model: "Preet 987", numberPlate: "GJ-10-AB-4444" },
  });

  const seniorStaff = await prisma.user.create({
    data: {
      companyId: company.id,
      name: "ભીખુભાઈ (સિનિયર સ્ટાફ)",
      email: "bhikhu@harvestererp.com",
      phone: "9876500001",
      passwordHash,
      pinHash,
      role: "staff",
      canViewAll: true,
      assignedMachineId: machine1.id,
    },
  });

  const staff2 = await prisma.user.create({
    data: {
      companyId: company.id,
      name: "રાજેશભાઈ (સ્ટાફ)",
      email: "rajesh@harvestererp.com",
      phone: "9876500002",
      passwordHash,
      pinHash,
      role: "staff",
      canViewAll: false,
      assignedMachineId: machine2.id,
    },
  });

  const driver1 = await prisma.driver.create({
    data: { companyId: company.id, name: "ગુરપ્રીત સિંહ (પંજાબી ડ્રાઈવર)", phone: "9811111111", assignedMachineId: machine1.id },
  });
  const driver2 = await prisma.driver.create({
    data: { companyId: company.id, name: "હરજીત સિંહ (ડ્રાઈવર)", phone: "9822222222", assignedMachineId: machine2.id },
  });

  const cropsData = [
    { name: "ઘઉં", defaultRate: 1000 },
    { name: "રાયડો", defaultRate: 1000 },
    { name: "સોયાબીન", defaultRate: 700 },
    { name: "મગ", defaultRate: 600 },
    { name: "તલ", defaultRate: 600 },
    { name: "અડદ", defaultRate: 600 },
    { name: "ચોખા", defaultRate: 1200 },
  ];
  const crops = [];
  for (const c of cropsData) {
    crops.push(await prisma.crop.create({ data: { companyId: company.id, ...c } }));
  }

  for (const v of ["લાલપુર", "સિંગચ", "બેરાજા", "જામનગર ગ્રામ્ય", "ધ્રોલ"]) {
    await prisma.village.create({ data: { companyId: company.id, name: v } });
  }

  const farmer1 = await prisma.farmer.create({
    data: { companyId: company.id, name: "રમેશભાઈ પટેલ", phone: "9825011223", village: "લાલપુર" },
  });
  const farmer2 = await prisma.farmer.create({
    data: { companyId: company.id, name: "ભગાભાઈ સિંગચ", phone: "9825044556", village: "સિંગચ" },
  });

  await prisma.workEntry.create({
    data: {
      companyId: company.id,
      season: "2026-Ghau",
      farmerId: farmer1.id,
      farmerName: farmer1.name,
      farmerPhone: farmer1.phone,
      village: farmer1.village,
      cropId: crops[0].id,
      cropName: crops[0].name,
      vigha: 8.5,
      rate: 1000,
      totalAmount: 8500,
      paidAmount: 5500,
      pendingAmount: 3000,
      machineId: machine1.id,
      createdByUserId: seniorStaff.id,
      receivedByUserId: seniorStaff.id,
    },
  });

  await prisma.workEntry.create({
    data: {
      companyId: company.id,
      season: "2026-Ghau",
      farmerId: farmer2.id,
      farmerName: farmer2.name,
      farmerPhone: farmer2.phone,
      village: farmer2.village,
      cropId: crops[1].id,
      cropName: crops[1].name,
      vigha: 6.0,
      rate: 1000,
      totalAmount: 6000,
      paidAmount: 6000,
      pendingAmount: 0,
      machineId: machine2.id,
      createdByUserId: staff2.id,
      receivedByUserId: admin.id,
    },
  });

  await prisma.expense.create({
    data: {
      companyId: company.id,
      categoryType: "diesel",
      categoryLabel: "ડીઝલ",
      amount: 5500,
      machineId: machine1.id,
      paidByUserId: seniorStaff.id,
      pumpName: "લાલપુર HP પંપ",
      liters: 60,
      billNumber: "HP-4521",
      note: "ફુલ ટાંકી ડીઝલ",
    },
  });

  await prisma.expense.create({
    data: {
      companyId: company.id,
      categoryType: "driver_advance",
      categoryLabel: "ડ્રાઈવર ઉપાડ",
      amount: 2000,
      machineId: machine1.id,
      paidByUserId: seniorStaff.id,
      driverId: driver1.id,
      note: "સીઝન ઉપાડ",
    },
  });

  await prisma.bookingTask.create({
    data: {
      companyId: company.id,
      farmerId: farmer1.id,
      farmerName: "કાંતિભાઈ જાડેજા",
      phone: "9898012345",
      village: "બેરાજા",
      cropId: crops[0].id,
      cropName: "ઘઉં",
      approxVigha: 12,
      assignedMachineId: machine1.id,
      assignedStaffId: seniorStaff.id,
      status: "pending",
    },
  });

  await prisma.transfer.create({
    data: {
      companyId: company.id,
      fromUserId: seniorStaff.id,
      toUserId: admin.id,
      amount: 3000,
      status: "pending",
      note: "આજની રોકડ જમા",
    },
  });

  await prisma.machineMaintenance.create({
    data: {
      companyId: company.id,
      machineId: machine1.id,
      serviceType: "એન્જિન ઓઇલ અને ફિલ્ટર સર્વિસ",
      hourMeter: 450,
      nextDueHours: 550,
      cost: 4200,
      note: "દર ૧૦૦ કલાકે ચેક કરવું",
    },
  });

  await prisma.galleryItem.createMany({
    data: [
      {
        companyId: company.id,
        title: "મહાદેવ હાર્વેસ્ટર ફ્લીટ",
        category: "અમારા મશીન",
        imageUrl: "/images/hero-fleet.jpg",
        description: "સવારના સમયે ખેતરોમાં જવા તૈયાર અમારા આધુનિક હાર્વેસ્ટર.",
      },
      {
        companyId: company.id,
        title: "ઘઉંના ખેતરમાં ઝડપી કાપણી",
        category: "ઘઉંની કાપણી",
        imageUrl: "/images/gallery-wheat.jpg",
        description: "સૌરાષ્ટ્રના ખેતરોમાં શુદ્ધ અને નુકસાન વગર ઘઉંની કાપણી.",
      },
      {
        companyId: company.id,
        title: "ખેડૂતોના ખેતરમાં લાઇવ કામગીરી",
        category: "ખેતરમાં કામ",
        imageUrl: "/images/gallery-farmer.jpg",
        description: "ખેડૂતોની હાજરીમાં સમયસર અને વિશ્વાસપાત્ર હાર્વેસ્ટિંગ.",
      },
    ],
  });

  console.log("Seed completed! Super Admin / Admin / Staff created.");
  console.log({ superAdmin: superAdmin.phone, admin: admin.phone, seniorStaff: seniorStaff.phone, staff2: staff2.phone });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
