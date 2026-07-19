import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...\n");

  // Clean existing data in dependency order
  await prisma.activityLog.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.rewardPoint.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.coupon.deleteMany();
  await prisma.saleItem.deleteMany();
  await prisma.sale.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.purchaseItem.deleteMany();
  await prisma.purchaseOrder.deleteMany();
  await prisma.supplier.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.productCategory.deleteMany();
  await prisma.transfer.deleteMany();
  await prisma.inventoryLog.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.product.deleteMany();
  await prisma.payroll.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.income.deleteMany();
  await prisma.expense.deleteMany();
  await prisma.membershipPayment.deleteMany();
  await prisma.membership.deleteMany();
  await prisma.membershipPlan.deleteMany();
  await prisma.trainerSession.deleteMany();
  await prisma.trainer.deleteMany();
  await prisma.workoutExercise.deleteMany();
  await prisma.exercise.deleteMany();
  await prisma.workoutPlan.deleteMany();
  await prisma.dietPlan.deleteMany();
  await prisma.food.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.member.deleteMany();
  await prisma.branch.deleteMany();
  await prisma.permission.deleteMany();
  await prisma.role.deleteMany();
  await prisma.user.deleteMany();
  await prisma.setting.deleteMany();

  console.log("  Cleaned existing data");

  // ── SETTINGS ──────────────────────────────────
  const settings = [
    { key: "gym_name", value: "GymERP Pro Fitness Center", group: "general" },
    { key: "gym_address", value: "123 Fitness Blvd, Suite 100", group: "general" },
    { key: "gym_phone", value: "+1-555-GYM-ERP", group: "general" },
    { key: "gym_email", value: "info@gym-erp.com", group: "general" },
    { key: "gym_currency", value: "USD", group: "general" },
    { key: "gym_timezone", value: "America/New_York", group: "general" },
    { key: "gym_date_format", value: "MM/DD/YYYY", group: "general" },
    { key: "tax_rate", value: "8.5", group: "billing" },
    { key: "default_membership_duration", value: "30", group: "membership" },
    { key: "max_checkin_hours", value: "24", group: "attendance" },
    { key: "allow_online_renewal", value: "true", group: "membership" },
    { key: "enable_notifications", value: "true", group: "system" },
    { key: "session_timeout", value: "60", group: "security" },
    { key: "max_login_attempts", value: "5", group: "security" },
    { key: "low_stock_threshold", value: "10", group: "inventory" },
    { key: "enable_reward_points", value: "true", group: "loyalty" },
    { key: "points_per_dollar", value: "10", group: "loyalty" },
    { key: "opening_time", value: "05:00", group: "hours" },
    { key: "closing_time", value: "23:00", group: "hours" },
    { key: "pwa_enabled", value: "true", group: "system" },
  ];
  for (const s of settings) {
    await prisma.setting.create({ data: s });
  }
  console.log("  ✓ Settings seeded");

  // ── ROLES ─────────────────────────────────────
  const roleData = [
    { name: "SUPER_ADMIN", description: "Full system access", isSystem: true },
    { name: "ADMIN", description: "Administrative access", isSystem: true },
    { name: "MANAGER", description: "Branch/Gym manager", isSystem: true },
    { name: "TRAINER", description: "Personal trainer", isSystem: true },
    { name: "STAFF", description: "Front desk staff", isSystem: true },
    { name: "ACCOUNTANT", description: "Finance & accounting", isSystem: false },
    { name: "NUTRITIONIST", description: "Diet & nutrition specialist", isSystem: false },
  ];
  for (const r of roleData) {
    await prisma.role.create({ data: r });
  }
  console.log("  ✓ Roles seeded");

  // ── PERMISSIONS ───────────────────────────────
  const roles = await prisma.role.findMany();
  const resources = ["members", "memberships", "attendance", "products", "sales", "purchases", "inventory", "employees", "workouts", "finances", "reports", "settings", "users"];
  const actions = ["create", "read", "update", "delete", "manage"];
  for (const role of roles) {
    for (const resource of resources) {
      if (role.name === "SUPER_ADMIN" || role.name === "ADMIN") {
        await prisma.permission.create({ data: { roleId: role.id, resource, action: "manage" } });
      } else if (role.name === "MANAGER" && resource !== "settings" && resource !== "users") {
        await prisma.permission.create({ data: { roleId: role.id, resource, action: "manage" } });
      } else if (role.name === "STAFF" && ["members", "attendance", "products", "sales"].includes(resource)) {
        await prisma.permission.create({ data: { roleId: role.id, resource, action: "read" } });
        if (resource === "attendance" || resource === "sales") {
          await prisma.permission.create({ data: { roleId: role.id, resource, action: "create" } });
        }
      } else if (role.name === "TRAINER" && ["members", "workouts", "attendance"].includes(resource)) {
        await prisma.permission.create({ data: { roleId: role.id, resource, action: "read" } });
        await prisma.permission.create({ data: { roleId: role.id, resource, action: "update" } });
      }
    }
  }
  console.log("  ✓ Permissions seeded");

  // ── BRANCHES ──────────────────────────────────
  const branchData = [
    { name: "Main Downtown Gym", code: "BR-MAIN", address: "123 Fitness Blvd, Downtown", city: "New York", state: "NY", zipCode: "10001", phone: "+1-555-0100", email: "downtown@gym-erp.com" },
    { name: "Uptown Elite Center", code: "BR-UPTOWN", address: "456 Health Ave, Uptown", city: "New York", state: "NY", zipCode: "10065", phone: "+1-555-0200", email: "uptown@gym-erp.com" },
    { name: "Brooklyn Fitness Hub", code: "BR-BKLYN", address: "789 Strength St, Brooklyn", city: "New York", state: "NY", zipCode: "11201", phone: "+1-555-0300", email: "brooklyn@gym-erp.com" },
  ];
  for (const b of branchData) {
    await prisma.branch.create({ data: b });
  }
  console.log("  ✓ Branches seeded");

  // ── USERS ─────────────────────────────────────
  const branches = await prisma.branch.findMany();
  const hash = await bcrypt.hash("password123", 12);
  const userData = [
    { email: "admin@gym-erp.com", password: hash, firstName: "Super", lastName: "Admin", role: "SUPER_ADMIN", branchId: branches[0].id },
    { email: "manager@gym-erp.com", password: hash, firstName: "John", lastName: "Manager", role: "MANAGER", branchId: branches[0].id },
    { email: "manager2@gym-erp.com", password: hash, firstName: "Sarah", lastName: "Uptown", role: "MANAGER", branchId: branches[1].id },
    { email: "manager3@gym-erp.com", password: hash, firstName: "Mike", lastName: "Brooklyn", role: "MANAGER", branchId: branches[2].id },
    { email: "trainer@gym-erp.com", password: hash, firstName: "Mike", lastName: "Trainer", role: "TRAINER", branchId: branches[0].id },
    { email: "staff@gym-erp.com", password: hash, firstName: "Jessica", lastName: "Staff", role: "STAFF", branchId: branches[0].id },
    { email: "accountant@gym-erp.com", password: hash, firstName: "Robert", lastName: "Finance", role: "ACCOUNTANT", branchId: branches[0].id },
    { email: "nutrition@gym-erp.com", password: hash, firstName: "Lisa", lastName: "Nutrition", role: "NUTRITIONIST", branchId: branches[0].id },
    { email: "trainer2@gym-erp.com", password: hash, firstName: "Alex", lastName: "Strong", role: "TRAINER", branchId: branches[1].id },
    { email: "trainer3@gym-erp.com", password: hash, firstName: "Emma", lastName: "Flex", role: "TRAINER", branchId: branches[2].id },
  ];
  for (const u of userData) {
    await prisma.user.create({ data: u });
  }
  console.log("  ✓ Users seeded");

  // ── EMPLOYEES ─────────────────────────────────
  const users = await prisma.user.findMany();
  const empData = [
    { employeeCode: "EMP-001", userId: users[0].id, branchId: branches[0].id, firstName: "Super", lastName: "Admin", email: users[0].email, position: "System Administrator", department: "Management", salary: 95000, hireDate: new Date("2023-01-01") },
    { employeeCode: "EMP-002", userId: users[1].id, branchId: branches[0].id, firstName: "John", lastName: "Manager", email: users[1].email, position: "General Manager", department: "Management", salary: 75000, hireDate: new Date("2023-02-15") },
    { employeeCode: "EMP-003", userId: users[4].id, branchId: branches[0].id, firstName: "Mike", lastName: "Trainer", email: users[4].email, position: "Senior Personal Trainer", department: "Training", salary: 55000, hireDate: new Date("2023-03-01") },
    { employeeCode: "EMP-004", userId: users[5].id, branchId: branches[0].id, firstName: "Jessica", lastName: "Staff", email: users[5].email, position: "Front Desk Associate", department: "Operations", salary: 38000, hireDate: new Date("2024-01-10") },
    { employeeCode: "EMP-005", userId: users[6].id, branchId: branches[0].id, firstName: "Robert", lastName: "Finance", email: users[6].email, position: "Accountant", department: "Finance", salary: 62000, hireDate: new Date("2023-06-01") },
    { employeeCode: "EMP-006", userId: users[7].id, branchId: branches[0].id, firstName: "Lisa", lastName: "Nutrition", email: users[7].email, position: "Nutritionist", department: "Wellness", salary: 58000, hireDate: new Date("2024-03-01") },
    { employeeCode: "EMP-007", userId: users[8].id, branchId: branches[1].id, firstName: "Alex", lastName: "Strong", email: users[8].email, position: "Personal Trainer", department: "Training", salary: 52000, hireDate: new Date("2024-02-01") },
    { employeeCode: "EMP-008", userId: users[9].id, branchId: branches[2].id, firstName: "Emma", lastName: "Flex", email: users[9].email, position: "Personal Trainer", department: "Training", salary: 53000, hireDate: new Date("2024-04-01") },
  ];
  for (const e of empData) {
    await prisma.employee.create({ data: e });
  }
  console.log("  ✓ Employees seeded");

  // ── TRAINERS ──────────────────────────────────
  const trainerData = [
    { userId: users[4].id, employeeId: (await prisma.employee.findFirst({ where: { userId: users[4].id } }))!.id, firstName: "Mike", lastName: "Trainer", email: users[4].email, phone: "+1-555-1001", specialization: "Strength & Conditioning", certifications: "NASM-CPT, CSCS", hourlyRate: 65, commissionPct: 60, rating: 4.8, maxClients: 15 },
    { userId: users[8].id, employeeId: (await prisma.employee.findFirst({ where: { userId: users[8].id } }))!.id, firstName: "Alex", lastName: "Strong", email: users[8].email, phone: "+1-555-1002", specialization: "Bodybuilding & Hypertrophy", certifications: "ACE-CPT, ISSN", hourlyRate: 55, commissionPct: 55, rating: 4.6, maxClients: 12 },
    { userId: users[9].id, employeeId: (await prisma.employee.findFirst({ where: { userId: users[9].id } }))!.id, firstName: "Emma", lastName: "Flex", email: users[9].email, phone: "+1-555-1003", specialization: "Yoga & Flexibility", certifications: "RYT-500, ACE-GFI", hourlyRate: 50, commissionPct: 55, rating: 4.9, maxClients: 10 },
  ];
  for (const t of trainerData) {
    await prisma.trainer.create({ data: t });
  }
  console.log("  ✓ Trainers seeded");

  // ── MEMBERS ───────────────────────────────────
  const memberData = [
    { memberId: "MEM-001", firstName: "Alice", lastName: "Johnson", email: "alice.j@email.com", phone: "+1-555-2001", dateOfBirth: new Date("1990-05-15"), gender: "Female", address: "100 Park Ave", city: "New York", state: "NY", zipCode: "10002", occupation: "Software Engineer", emergencyName: "Bob Johnson", emergencyPhone: "+1-555-2002", healthNotes: "Mild asthma, uses inhaler before cardio", photoConsent: true, status: "ACTIVE", joinDate: new Date("2024-01-15"), totalVisits: 87 },
    { memberId: "MEM-002", firstName: "Bob", lastName: "Smith", email: "bob.smith@email.com", phone: "+1-555-2003", dateOfBirth: new Date("1985-08-22"), gender: "Male", address: "200 Broadway", city: "New York", state: "NY", zipCode: "10003", occupation: "Lawyer", emergencyName: "Jane Smith", emergencyPhone: "+1-555-2004", healthNotes: "Previous shoulder injury, avoid overhead pressing", photoConsent: true, status: "ACTIVE", joinDate: new Date("2024-03-01"), totalVisits: 120 },
    { memberId: "MEM-003", firstName: "Carol", lastName: "Williams", email: "carol.w@email.com", phone: "+1-555-2005", dateOfBirth: new Date("1995-12-03"), gender: "Female", address: "50 Central Park S", city: "New York", state: "NY", zipCode: "10019", occupation: "Doctor", emergencyName: "David Williams", emergencyPhone: "+1-555-2006", photoConsent: true, status: "ACTIVE", joinDate: new Date("2024-06-01"), totalVisits: 45 },
    { memberId: "MEM-004", firstName: "David", lastName: "Brown", email: "david.b@email.com", phone: "+1-555-2007", dateOfBirth: new Date("1988-03-18"), gender: "Male", address: "75 Lexington Ave", city: "New York", state: "NY", zipCode: "10016", occupation: "Teacher", emergencyName: "Sarah Brown", emergencyPhone: "+1-555-2008", photoConsent: false, status: "FROZEN", joinDate: new Date("2024-02-01"), totalVisits: 30 },
    { memberId: "MEM-005", firstName: "Eve", lastName: "Davis", email: "eve.davis@email.com", phone: "+1-555-2009", dateOfBirth: new Date("1992-07-30"), gender: "Female", address: "300 Madison Ave", city: "New York", state: "NY", zipCode: "10017", occupation: "Designer", emergencyName: "Frank Davis", emergencyPhone: "+1-555-2010", photoConsent: true, status: "ACTIVE", joinDate: new Date("2024-04-15"), totalVisits: 65 },
    { memberId: "MEM-006", firstName: "Frank", lastName: "Wilson", email: "frank.w@email.com", phone: "+1-555-2011", dateOfBirth: new Date("1991-11-10"), gender: "Male", address: "500 5th Ave", city: "New York", state: "NY", zipCode: "10018", occupation: "Architect", emergencyName: "Grace Wilson", emergencyPhone: "+1-555-2012", photoConsent: true, status: "ACTIVE", joinDate: new Date("2024-07-01"), totalVisits: 22 },
    { memberId: "MEM-007", firstName: "Grace", lastName: "Lee", email: "grace.lee@email.com", phone: "+1-555-2013", dateOfBirth: new Date("1996-04-25"), gender: "Female", address: "10 Wall St", city: "New York", state: "NY", zipCode: "10005", occupation: "Analyst", emergencyName: "Henry Lee", emergencyPhone: "+1-555-2014", photoConsent: true, status: "ACTIVE", joinDate: new Date("2024-09-01"), totalVisits: 10 },
    { memberId: "MEM-008", firstName: "Henry", lastName: "Taylor", email: "henry.t@email.com", phone: "+1-555-2015", dateOfBirth: new Date("1987-09-14"), gender: "Male", address: "800 3rd Ave", city: "New York", state: "NY", zipCode: "10022", occupation: "Consultant", emergencyName: "Ivy Taylor", emergencyPhone: "+1-555-2016", photoConsent: true, status: "ACTIVE", joinDate: new Date("2023-11-01"), totalVisits: 150 },
    { memberId: "MEM-009", firstName: "Ivy", lastName: "Chen", email: "ivy.chen@email.com", phone: "+1-555-2017", dateOfBirth: new Date("1994-01-08"), gender: "Female", address: "60 Hudson St", city: "New York", state: "NY", zipCode: "10013", occupation: "Marketing Manager", emergencyName: "Jack Chen", emergencyPhone: "+1-555-2018", photoConsent: true, status: "ACTIVE", joinDate: new Date("2024-05-20"), totalVisits: 55 },
    { memberId: "MEM-010", firstName: "Jack", lastName: "Anderson", email: "jack.a@email.com", phone: "+1-555-2019", dateOfBirth: new Date("1989-06-12"), gender: "Male", address: "1 World Trade Center", city: "New York", state: "NY", zipCode: "10006", occupation: "Engineer", emergencyName: "Karen Anderson", emergencyPhone: "+1-555-2020", photoConsent: true, status: "ACTIVE", joinDate: new Date("2024-08-15"), totalVisits: 18 },
    { memberId: "MEM-011", firstName: "Karen", lastName: "Martinez", email: "karen.m@email.com", phone: "+1-555-2021", dateOfBirth: new Date("1993-10-05"), gender: "Female", address: "200 E 42nd St", city: "New York", state: "NY", zipCode: "10017", occupation: "Nurse", emergencyName: "Luis Martinez", emergencyPhone: "+1-555-2022", photoConsent: true, status: "ACTIVE", joinDate: new Date("2024-10-01"), totalVisits: 8 },
    { memberId: "MEM-012", firstName: "Luis", lastName: "Garcia", email: "luis.g@email.com", phone: "+1-555-2023", dateOfBirth: new Date("1986-02-28"), gender: "Male", address: "350 W 50th St", city: "New York", state: "NY", zipCode: "10019", occupation: "Chef", healthNotes: "Lower back issues, avoid heavy deadlifts", photoConsent: true, status: "ACTIVE", joinDate: new Date("2024-01-05"), totalVisits: 95 },
  ];
  for (const m of memberData) {
    await prisma.member.create({ data: m });
  }
  console.log("  ✓ Members seeded");

  const members = await prisma.member.findMany();

  // ── MEMBERSHIP PLANS ──────────────────────────
  const planData = [
    { name: "Basic Monthly", description: "Essential gym access", durationDays: 30, price: 49.99, features: "Gym access during staffed hours\nLocker room access\nFree fitness assessment" },
    { name: "Standard Monthly", description: "Full gym experience", durationDays: 30, price: 79.99, features: "Unlimited gym access\nGroup fitness classes\nLocker room with showers\n1 Free guest pass/month" },
    { name: "Premium Monthly", description: "The ultimate membership", durationDays: 30, price: 119.99, discountPrice: 99.99, features: "All Standard features\nUnlimited guest passes\n2 Personal training sessions/month\nSauna & steam room\nNutrition consultation" },
    { name: "Quarterly Saver", description: "Save with quarterly commitment", durationDays: 90, price: 199.99, discountPrice: 179.99, features: "All Standard features\nPriority class booking\n10% off store purchases" },
    { name: "Yearly Elite", description: "Best value — full year", durationDays: 365, price: 599.99, discountPrice: 499.99, features: "All Premium features\nUnlimited PT sessions\n30% off store purchases\nPriority maintenance requests\nFree towel service" },
    { name: "Student Monthly", description: "Budget-friendly for students", durationDays: 30, price: 29.99, features: "Gym access (off-peak hours)\nValid student ID required\nLocker room access" },
    { name: "Off-Peak Monthly", description: "Train during quiet hours", durationDays: 30, price: 39.99, features: "Gym access 9AM-4PM only\nLocker room access\nFree Wi-Fi" },
    { name: "Day Pass", description: "Single day access", durationDays: 1, price: 15.00, features: "Full gym access for one day\nLocker room access" },
  ];
  for (const p of planData) {
    await prisma.membershipPlan.create({ data: p });
  }
  console.log("  ✓ Membership Plans seeded");

  const plans = await prisma.membershipPlan.findMany();

  // ── MEMBERSHIPS ───────────────────────────────
  const membershipData = [
    { memberId: members[0].id, planId: plans[0].id, startDate: new Date("2024-01-15"), endDate: new Date("2025-01-15"), status: "ACTIVE", paymentStatus: "PAID", amountPaid: 549.99, discount: 50, tax: 46.75, totalAmount: 549.99 },
    { memberId: members[1].id, planId: plans[4].id, startDate: new Date("2024-03-01"), endDate: new Date("2025-03-01"), status: "ACTIVE", paymentStatus: "PAID", amountPaid: 499.99, discount: 100, tax: 42.50, totalAmount: 499.99 },
    { memberId: members[2].id, planId: plans[1].id, startDate: new Date("2024-06-01"), endDate: new Date("2025-06-01"), status: "ACTIVE", paymentStatus: "PAID", amountPaid: 79.99, discount: 0, tax: 6.80, totalAmount: 79.99 },
    { memberId: members[3].id, planId: plans[2].id, startDate: new Date("2024-02-01"), endDate: new Date("2024-05-01"), status: "CANCELLED", paymentStatus: "REFUNDED", amountPaid: 99.99, discount: 20, tax: 8.50, totalAmount: 99.99 },
    { memberId: members[4].id, planId: plans[3].id, startDate: new Date("2024-04-15"), endDate: new Date("2024-07-15"), status: "EXPIRED", paymentStatus: "PAID", amountPaid: 179.99, discount: 20, tax: 15.30, totalAmount: 179.99 },
    { memberId: members[5].id, planId: plans[0].id, startDate: new Date("2024-07-01"), endDate: new Date("2025-07-01"), status: "ACTIVE", paymentStatus: "PAID", amountPaid: 49.99, discount: 0, tax: 4.25, totalAmount: 49.99 },
    { memberId: members[6].id, planId: plans[2].id, startDate: new Date("2024-09-01"), endDate: new Date("2025-09-01"), status: "ACTIVE", paymentStatus: "PAID", amountPaid: 99.99, discount: 20, tax: 8.50, totalAmount: 99.99 },
    { memberId: members[7].id, planId: plans[4].id, startDate: new Date("2023-11-01"), endDate: new Date("2024-11-01"), status: "ACTIVE", paymentStatus: "PAID", amountPaid: 499.99, discount: 100, tax: 42.50, totalAmount: 499.99 },
    { memberId: members[8].id, planId: plans[1].id, startDate: new Date("2024-05-20"), endDate: new Date("2025-05-20"), status: "ACTIVE", paymentStatus: "PAID", amountPaid: 79.99, discount: 0, tax: 6.80, totalAmount: 79.99 },
    { memberId: members[9].id, planId: plans[5].id, startDate: new Date("2024-08-15"), endDate: new Date("2024-09-15"), status: "ACTIVE", paymentStatus: "PAID", amountPaid: 29.99, discount: 0, tax: 2.55, totalAmount: 29.99 },
    { memberId: members[10].id, planId: plans[0].id, startDate: new Date("2024-10-01"), endDate: new Date("2025-10-01"), status: "ACTIVE", paymentStatus: "PENDING", amountPaid: 49.99, discount: 0, tax: 4.25, totalAmount: 49.99 },
    { memberId: members[11].id, planId: plans[4].id, startDate: new Date("2024-01-05"), endDate: new Date("2025-01-05"), status: "ACTIVE", paymentStatus: "PAID", amountPaid: 499.99, discount: 100, tax: 42.50, totalAmount: 499.99 },
  ];
  for (const m of membershipData) {
    await prisma.membership.create({ data: m });
  }
  console.log("  ✓ Memberships seeded");

  const memberships = await prisma.membership.findMany();

  // ── MEMBERSHIP PAYMENTS ───────────────────────
  const membershipPaymentData = [
    { membershipId: memberships[0].id, memberId: members[0].id, amount: 549.99, method: "CREDIT_CARD", status: "COMPLETED", paidAt: new Date("2024-01-15"), reference: "CH-001", transactionId: "txn_001" },
    { membershipId: memberships[1].id, memberId: members[1].id, amount: 499.99, method: "BANK_TRANSFER", status: "COMPLETED", paidAt: new Date("2024-03-01"), reference: "CH-002", transactionId: "txn_002" },
    { membershipId: memberships[2].id, memberId: members[2].id, amount: 79.99, method: "CREDIT_CARD", status: "COMPLETED", paidAt: new Date("2024-06-01"), reference: "CH-003", transactionId: "txn_003" },
    { membershipId: memberships[7].id, memberId: members[7].id, amount: 499.99, method: "DEBIT_CARD", status: "COMPLETED", paidAt: new Date("2023-11-01"), reference: "CH-004", transactionId: "txn_004" },
    { membershipId: memberships[11].id, memberId: members[11].id, amount: 499.99, method: "CREDIT_CARD", status: "COMPLETED", paidAt: new Date("2024-01-05"), reference: "CH-005", transactionId: "txn_005" },
  ];
  for (const p of membershipPaymentData) {
    await prisma.membershipPayment.create({ data: p });
  }
  console.log("  ✓ Membership Payments seeded");

  // ── ATTENDANCE ────────────────────────────────
  const trainers = await prisma.trainer.findMany();
  for (let i = 0; i < 60; i++) {
    const memberIdx = i % members.length;
    const day = new Date();
    day.setDate(day.getDate() - Math.floor(i / 3));
    const checkIn = new Date(day);
    checkIn.setHours(6 + (i % 12), (i * 7) % 60);
    const checkOut = new Date(checkIn);
    checkOut.setHours(checkIn.getHours() + 1 + (i % 2));
    const member = members[memberIdx];
    if (member) {
      await prisma.attendance.create({
        data: {
          memberId: member.id,
          checkIn,
          checkOut,
          type: i % 5 === 0 ? "CLASS" : "CHECK_IN",
          verifiedBy: users[i % users.length].id,
          verificationMethod: i % 2 === 0 ? "FINGERPRINT" : "CARD",
        },
      });
    }
  }
  console.log("  ✓ Attendance seeded");

  // ── TRAINER SESSIONS ──────────────────────────
  for (let i = 0; i < 20; i++) {
    const memberIdx = i % members.length;
    const trainerIdx = i % trainers.length;
    const day = new Date();
    day.setDate(day.getDate() + (i % 14));
    day.setHours(9 + (i % 8), 0);
    const m = members[memberIdx];
    const t = trainers[trainerIdx];
    if (m && t) {
      await prisma.trainerSession.create({
        data: {
          trainerId: t.id,
          memberId: m.id,
          scheduledAt: day,
          duration: 60,
          status: i < 15 ? "COMPLETED" : "SCHEDULED",
          type: i % 3 === 0 ? "GROUP" : "PERSONAL",
          notes: i < 15 ? "Great session, focused on form correction" : undefined,
          completedAt: i < 15 ? new Date(day.getTime() + 3600000) : undefined,
          rating: i < 15 ? (3 + (i % 3)) : undefined,
          price: t.hourlyRate,
        },
      });
    }
  }
  console.log("  ✓ Trainer Sessions seeded");

  // ── EXERCISES ─────────────────────────────────
  const exerciseData = [
    { name: "Bench Press", category: "Strength", muscleGroup: "Chest", equipment: "Barbell", difficulty: "Intermediate" },
    { name: "Incline Dumbbell Press", category: "Strength", muscleGroup: "Chest", equipment: "Dumbbell", difficulty: "Intermediate" },
    { name: "Cable Fly", category: "Strength", muscleGroup: "Chest", equipment: "Cable", difficulty: "Beginner" },
    { name: "Push Up", category: "Bodyweight", muscleGroup: "Chest", equipment: "None", difficulty: "Beginner" },
    { name: "Squat", category: "Strength", muscleGroup: "Legs", equipment: "Barbell", difficulty: "Advanced" },
    { name: "Leg Press", category: "Strength", muscleGroup: "Legs", equipment: "Machine", difficulty: "Intermediate" },
    { name: "Romanian Deadlift", category: "Strength", muscleGroup: "Legs", equipment: "Barbell", difficulty: "Intermediate" },
    { name: "Leg Extension", category: "Strength", muscleGroup: "Legs", equipment: "Machine", difficulty: "Beginner" },
    { name: "Deadlift", category: "Strength", muscleGroup: "Back", equipment: "Barbell", difficulty: "Advanced" },
    { name: "Pull Up", category: "Bodyweight", muscleGroup: "Back", equipment: "Bar", difficulty: "Intermediate" },
    { name: "Lat Pulldown", category: "Strength", muscleGroup: "Back", equipment: "Cable", difficulty: "Beginner" },
    { name: "Seated Row", category: "Strength", muscleGroup: "Back", equipment: "Cable", difficulty: "Beginner" },
    { name: "Shoulder Press", category: "Strength", muscleGroup: "Shoulders", equipment: "Dumbbell", difficulty: "Intermediate" },
    { name: "Lateral Raise", category: "Strength", muscleGroup: "Shoulders", equipment: "Dumbbell", difficulty: "Beginner" },
    { name: "Face Pull", category: "Strength", muscleGroup: "Shoulders", equipment: "Cable", difficulty: "Beginner" },
    { name: "Bicep Curl", category: "Strength", muscleGroup: "Arms", equipment: "Dumbbell", difficulty: "Beginner" },
    { name: "Hammer Curl", category: "Strength", muscleGroup: "Arms", equipment: "Dumbbell", difficulty: "Beginner" },
    { name: "Tricep Pushdown", category: "Strength", muscleGroup: "Arms", equipment: "Cable", difficulty: "Beginner" },
    { name: "Plank", category: "Core", muscleGroup: "Core", equipment: "None", difficulty: "Beginner" },
    { name: "Russian Twist", category: "Core", muscleGroup: "Core", equipment: "Medicine Ball", difficulty: "Intermediate" },
    { name: "Cable Crunch", category: "Core", muscleGroup: "Core", equipment: "Cable", difficulty: "Beginner" },
    { name: "Hanging Leg Raise", category: "Core", muscleGroup: "Core", equipment: "Bar", difficulty: "Advanced" },
    { name: "Treadmill Run", category: "Cardio", muscleGroup: "Full Body", equipment: "Treadmill", difficulty: "Beginner" },
    { name: "Stationary Bike", category: "Cardio", muscleGroup: "Legs", equipment: "Bike", difficulty: "Beginner" },
    { name: "Rowing Machine", category: "Cardio", muscleGroup: "Full Body", equipment: "Rower", difficulty: "Intermediate" },
  ];
  for (const e of exerciseData) {
    await prisma.exercise.create({ data: e });
  }
  console.log("  ✓ Exercises seeded");

  const exercises = await prisma.exercise.findMany();

  // ── WORKOUT PLANS ─────────────────────────────
  const workoutPlanData = [
    { memberId: members[0].id, name: "Upper Body Strength", description: "Push-focused upper body workout", difficulty: "Intermediate", duration: 60, dayOfWeek: 1, calories: 350, isTemplate: false },
    { memberId: members[0].id, name: "Lower Body Power", description: "Leg day with compound lifts", difficulty: "Advanced", duration: 75, dayOfWeek: 2, calories: 500, isTemplate: false },
    { memberId: members[1].id, name: "Full Body Burn", description: "Total body conditioning", difficulty: "Intermediate", duration: 45, dayOfWeek: 3, calories: 400, isTemplate: false },
    { memberId: null, name: "5x5 Strong Lifts", description: "Classic strength program", difficulty: "Intermediate", duration: 60, isTemplate: true },
    { memberId: null, name: "Push/Pull/Legs Split", description: "Popular 3-day split", difficulty: "Advanced", duration: 60, isTemplate: true },
  ];
  for (const w of workoutPlanData) {
    await prisma.workoutPlan.create({ data: w });
  }
  console.log("  ✓ Workout Plans seeded");

  const workoutPlans = await prisma.workoutPlan.findMany();

  // ── WORKOUT EXERCISES ─────────────────────────
  for (let i = 0; i < workoutPlans.length; i++) {
    const planExercises = exercises.slice(i * 5, i * 5 + 5);
    for (let j = 0; j < planExercises.length; j++) {
      await prisma.workoutExercise.create({
        data: {
          planId: workoutPlans[i].id,
          exerciseId: planExercises[j].id,
          sets: 3 + (j % 2),
          reps: 8 + (j % 5) * 2,
          weight: (20 + j * 10) as any,
          restTime: 60 + j * 15,
          order: j + 1,
        },
      });
    }
  }
  console.log("  ✓ Workout Exercises seeded");

  // ── DIET PLANS ────────────────────────────────
  await prisma.dietPlan.create({
    data: { memberId: members[0].id, name: "Lean Bulk - 3000 cal", description: "High protein lean bulk plan", goal: "MUSCLE_GAIN", calories: 3000, protein: 200, carbs: 350, fat: 65, startDate: new Date("2024-06-01"), endDate: new Date("2024-09-01") },
  });
  await prisma.dietPlan.create({
    data: { memberId: members[1].id, name: "Cut Phase - 2200 cal", description: "Calorie deficit for fat loss", goal: "FAT_LOSS", calories: 2200, protein: 180, carbs: 200, fat: 50, startDate: new Date("2024-07-01"), endDate: new Date("2024-10-01") },
  });
  console.log("  ✓ Diet Plans seeded");

  // ── FOODS ─────────────────────────────────────
  const foodData = [
    { name: "Chicken Breast (cooked)", category: "Meat", servingSize: "100g", calories: 165, protein: 31, carbs: 0, fat: 3.6 },
    { name: "White Rice (cooked)", category: "Grains", servingSize: "1 cup", calories: 206, protein: 4.3, carbs: 45, fat: 0.4 },
    { name: "Sweet Potato", category: "Vegetables", servingSize: "1 medium", calories: 103, protein: 2.3, carbs: 24, fat: 0.2 },
    { name: "Eggs (whole)", category: "Dairy", servingSize: "2 large", calories: 143, protein: 12.6, carbs: 0.6, fat: 9.5 },
    { name: "Salmon (cooked)", category: "Fish", servingSize: "100g", calories: 208, protein: 22, carbs: 0, fat: 13 },
    { name: "Greek Yogurt", category: "Dairy", servingSize: "200g", calories: 146, protein: 20, carbs: 8, fat: 3.8 },
    { name: "Oats", category: "Grains", servingSize: "100g", calories: 389, protein: 16.9, carbs: 66.3, fat: 6.9 },
    { name: "Banana", category: "Fruits", servingSize: "1 medium", calories: 105, protein: 1.3, carbs: 27, fat: 0.4 },
    { name: "Almonds", category: "Nuts", servingSize: "30g", calories: 164, protein: 6, carbs: 6.1, fat: 14.2 },
    { name: "Avocado", category: "Fruits", servingSize: "1/2 fruit", calories: 120, protein: 1.5, carbs: 6.4, fat: 11 },
    { name: "Whey Protein Isolate", category: "Supplements", servingSize: "1 scoop", calories: 120, protein: 27, carbs: 2, fat: 0.5 },
    { name: "Broccoli", category: "Vegetables", servingSize: "1 cup", calories: 55, protein: 4.2, carbs: 11, fat: 0.6 },
    { name: "Quinoa (cooked)", category: "Grains", servingSize: "1 cup", calories: 222, protein: 8.1, carbs: 39.4, fat: 3.6 },
    { name: "Lean Beef (cooked)", category: "Meat", servingSize: "100g", calories: 217, protein: 26, carbs: 0, fat: 12 },
    { name: "Mixed Berries", category: "Fruits", servingSize: "1 cup", calories: 84, protein: 1.1, carbs: 21, fat: 0.5 },
  ];
  for (const f of foodData) {
    await prisma.food.create({ data: f });
  }
  console.log("  ✓ Foods seeded");

  // ── PRODUCT CATEGORIES ────────────────────────
  const catData = [
    { name: "Protein", description: "Protein powders and shakes", sortOrder: 1 },
    { name: "Supplements", description: "Sports supplements", sortOrder: 2 },
    { name: "Vitamins", description: "Vitamin and mineral supplements", sortOrder: 3 },
    { name: "Apparel", description: "Gym clothing and wear", sortOrder: 4 },
    { name: "Accessories", description: "Gym accessories and gear", sortOrder: 5 },
    { name: "Equipment", description: "Fitness equipment", sortOrder: 6 },
    { name: "Snacks", description: "Healthy snacks and bars", sortOrder: 7 },
    { name: "Recovery", description: "Post-workout recovery products", sortOrder: 8 },
  ];
  for (const c of catData) {
    await prisma.productCategory.create({ data: c });
  }
  console.log("  ✓ Product Categories seeded");

  const productCats = await prisma.productCategory.findMany();

  // ── BRANDS ────────────────────────────────────
  const brandData = [
    { name: "MuscleTech", description: "Premium sports nutrition since 1995", website: "https://muscletech.com" },
    { name: "Optimum Nutrition", description: "World's #1 sports nutrition brand", website: "https://optimumnutrition.com" },
    { name: "BSN", description: "High-performance supplements", website: "https://bsn.com" },
    { name: "GymShark", description: "Premium fitness apparel", website: "https://gymshark.com" },
    { name: "Nike", description: "Global athletic footwear and apparel", website: "https://nike.com" },
    { name: "Rogue Fitness", description: "Professional strength equipment", website: "https://roguefitness.com" },
  ];
  for (const b of brandData) {
    await prisma.brand.create({ data: b });
  }
  console.log("  ✓ Brands seeded");

  const brands = await prisma.brand.findMany();

  // ── SUPPLIERS ─────────────────────────────────
  const supplierData = [
    { code: "SUP-001", name: "Premium Supplements Inc.", contactName: "Tom Wilson", email: "tom@pssupplements.com", phone: "+1-555-3001", city: "Los Angeles", state: "CA", paymentTerms: "NET30" },
    { code: "SUP-002", name: "Global Fitness Distributors", contactName: "Maria Rodriguez", email: "maria@gfd.com", phone: "+1-555-3002", city: "Miami", state: "FL", paymentTerms: "NET45" },
    { code: "SUP-003", name: "Health & Wellness Wholesale", contactName: "David Kim", email: "david@hww.com", phone: "+1-555-3003", city: "Chicago", state: "IL", paymentTerms: "NET30" },
  ];
  for (const s of supplierData) {
    await prisma.supplier.create({ data: s });
  }
  console.log("  ✓ Suppliers seeded");

  const suppliers = await prisma.supplier.findMany();

  // ── PRODUCTS ──────────────────────────────────
  const productData = [
    { sku: "SUP-001", name: "Whey Protein Isolate 2lb", categoryId: productCats[0].id, brandId: brands[1].id, supplierId: suppliers[0].id, price: 49.99, costPrice: 35.00, stock: 50, minStock: 10, unit: "jar" },
    { sku: "SUP-002", name: "Creatine Monohydrate 500g", categoryId: productCats[1].id, brandId: brands[0].id, supplierId: suppliers[0].id, price: 29.99, costPrice: 18.00, stock: 75, minStock: 15, unit: "tub" },
    { sku: "SUP-003", name: "Multivitamin Complex 90 tabs", categoryId: productCats[2].id, brandId: brands[1].id, supplierId: suppliers[1].id, price: 24.99, costPrice: 12.00, stock: 100, minStock: 20, unit: "bottle" },
    { sku: "SUP-004", name: "Pre-Workout Blast 300g", categoryId: productCats[1].id, brandId: brands[2].id, supplierId: suppliers[0].id, price: 39.99, costPrice: 22.00, stock: 40, minStock: 10, unit: "tub" },
    { sku: "SUP-005", name: "BCAA 2:1:1 400g", categoryId: productCats[1].id, brandId: brands[0].id, supplierId: suppliers[2].id, price: 34.99, costPrice: 20.00, stock: 60, minStock: 10, unit: "tub" },
    { sku: "SUP-006", name: "Glutamine Recovery 300g", categoryId: productCats[7].id, brandId: brands[1].id, supplierId: suppliers[1].id, price: 22.99, costPrice: 13.00, stock: 45, minStock: 10, unit: "tub" },
    { sku: "SUP-007", name: "Mass Gainer 5lb", categoryId: productCats[0].id, brandId: brands[0].id, supplierId: suppliers[0].id, price: 59.99, costPrice: 38.00, stock: 25, minStock: 5, unit: "bag" },
    { sku: "SUP-008", name: "L-Carnitine Liquid 1000mg", categoryId: productCats[1].id, brandId: brands[2].id, supplierId: suppliers[2].id, price: 32.99, costPrice: 19.00, stock: 55, minStock: 10, unit: "bottle" },
    { sku: "WEA-001", name: "Gym Pro T-Shirt", categoryId: productCats[3].id, brandId: brands[3].id, supplierId: suppliers[1].id, price: 34.99, costPrice: 15.00, stock: 80, minStock: 20, unit: "piece" },
    { sku: "WEA-002", name: "Training Shorts", categoryId: productCats[3].id, brandId: brands[3].id, supplierId: suppliers[1].id, price: 44.99, costPrice: 20.00, stock: 65, minStock: 15, unit: "piece" },
    { sku: "WEA-003", name: "Compression Leggings", categoryId: productCats[3].id, brandId: brands[4].id, supplierId: suppliers[1].id, price: 59.99, costPrice: 28.00, stock: 40, minStock: 10, unit: "piece" },
    { sku: "WEA-004", name: "Gym Hoodie", categoryId: productCats[3].id, brandId: brands[3].id, supplierId: suppliers[1].id, price: 69.99, costPrice: 32.00, stock: 30, minStock: 8, unit: "piece" },
    { sku: "WEA-005", name: "Training Tank Top", categoryId: productCats[3].id, brandId: brands[4].id, supplierId: suppliers[1].id, price: 29.99, costPrice: 12.00, stock: 90, minStock: 20, unit: "piece" },
    { sku: "ACC-001", name: "Lifting Straps", categoryId: productCats[4].id, brandId: brands[5].id, supplierId: suppliers[2].id, price: 19.99, costPrice: 8.00, stock: 45, minStock: 10, unit: "pair" },
    { sku: "ACC-002", name: "Gym Towel", categoryId: productCats[4].id, brandId: null, supplierId: suppliers[2].id, price: 14.99, costPrice: 5.00, stock: 120, minStock: 30, unit: "piece" },
    { sku: "ACC-003", name: "Shaker Bottle", categoryId: productCats[4].id, brandId: null, supplierId: suppliers[0].id, price: 12.99, costPrice: 4.00, stock: 100, minStock: 25, unit: "piece" },
    { sku: "ACC-004", name: "Water Bottle 1L", categoryId: productCats[4].id, brandId: null, supplierId: suppliers[0].id, price: 24.99, costPrice: 10.00, stock: 70, minStock: 15, unit: "piece" },
    { sku: "ACC-005", name: "Weight Lifting Belt", categoryId: productCats[4].id, brandId: brands[5].id, supplierId: suppliers[2].id, price: 49.99, costPrice: 25.00, stock: 20, minStock: 5, unit: "piece" },
    { sku: "EQP-001", name: "Resistance Bands Set", categoryId: productCats[5].id, brandId: brands[5].id, supplierId: suppliers[2].id, price: 29.99, costPrice: 14.00, stock: 30, minStock: 5, unit: "set" },
    { sku: "EQP-002", name: "Jump Rope Speed", categoryId: productCats[5].id, brandId: brands[5].id, supplierId: suppliers[2].id, price: 15.99, costPrice: 7.00, stock: 50, minStock: 10, unit: "piece" },
    { sku: "EQP-003", name: "Yoga Mat Premium", categoryId: productCats[5].id, brandId: null, supplierId: suppliers[1].id, price: 39.99, costPrice: 18.00, stock: 35, minStock: 8, unit: "piece" },
    { sku: "SNK-001", name: "Protein Bar Chocolate", categoryId: productCats[6].id, brandId: brands[1].id, supplierId: suppliers[0].id, price: 3.99, costPrice: 2.00, stock: 200, minStock: 50, unit: "piece" },
    { sku: "SNK-002", name: "Protein Bar Peanut Butter", categoryId: productCats[6].id, brandId: brands[1].id, supplierId: suppliers[0].id, price: 3.99, costPrice: 2.00, stock: 180, minStock: 50, unit: "piece" },
    { sku: "SNK-003", name: "Mixed Nuts Pack 200g", categoryId: productCats[6].id, brandId: null, supplierId: suppliers[2].id, price: 8.99, costPrice: 4.50, stock: 90, minStock: 20, unit: "pack" },
    { sku: "REC-001", name: "Magnesium Spray", categoryId: productCats[7].id, brandId: null, supplierId: suppliers[2].id, price: 18.99, costPrice: 9.00, stock: 40, minStock: 10, unit: "bottle" },
    { sku: "REC-002", name: "Foam Roller Premium", categoryId: productCats[7].id, brandId: brands[5].id, supplierId: suppliers[2].id, price: 34.99, costPrice: 18.00, stock: 25, minStock: 5, unit: "piece" },
  ];
  for (const p of productData) {
    await prisma.product.create({ data: p });
  }
  console.log("  ✓ Products seeded (skipping duplicates)");

  const products = await prisma.product.findMany();

  // ── INVENTORY ─────────────────────────────────
  for (const product of products) {
    for (const branch of branches) {
      await prisma.inventory.create({
        data: {
          productId: product.id,
          branchId: branch.id,
          quantity: Math.max(0, product.stock + Math.floor(Math.random() * 20 - 10)),
          location: `Aisle ${Math.ceil(Math.random() * 5)}`,
        },
      });
    }
  }
  console.log("  ✓ Inventory seeded");

  // ── INVENTORY LOGS ────────────────────────────
  const invProducts = products.slice(0, 5);
  for (const product of invProducts) {
    await prisma.inventoryLog.create({
      data: {
        productId: product.id,
        branchId: branches[0].id,
        userId: users[0].id,
        type: "INITIAL",
        quantity: product.stock,
        beforeQty: 0,
        afterQty: product.stock,
        reference: "Initial stock setup",
      },
    });
    await prisma.inventoryLog.create({
      data: {
        productId: product.id,
        branchId: branches[1].id,
        userId: users[0].id,
        type: "INITIAL",
        quantity: product.stock,
        beforeQty: 0,
        afterQty: product.stock,
        reference: "Initial stock setup",
      },
    });
  }
  console.log("  ✓ Inventory Logs seeded");

  // ── CUSTOMERS ─────────────────────────────────
  const customerData = [
    { code: "CUST-001", firstName: "Oliver", lastName: "Queen", email: "oliver.q@email.com", phone: "+1-555-4001", city: "New York", state: "NY" },
    { code: "CUST-002", firstName: "Sophie", lastName: "Turner", email: "sophie.t@email.com", phone: "+1-555-4002", city: "New York", state: "NY" },
    { code: "CUST-003", firstName: "Liam", lastName: "Nelson", email: "liam.n@email.com", phone: "+1-555-4003", city: "Brooklyn", state: "NY" },
    { code: "CUST-004", firstName: "Emma", lastName: "Watts", email: "emma.w@email.com", phone: "+1-555-4004", city: "New York", state: "NY" },
    { code: "CUST-005", firstName: "Noah", lastName: "Kent", email: "noah.k@email.com", phone: "+1-555-4005", city: "New York", state: "NY" },
  ];
  for (const c of customerData) {
    await prisma.customer.create({ data: c });
  }
  console.log("  ✓ Customers seeded");

  const customers = await prisma.customer.findMany();

  // ── SALES ─────────────────────────────────────
  for (let i = 0; i < 15; i++) {
    const day = new Date();
    day.setDate(day.getDate() - (i % 30));
    const invNum = `INV-${String(2024001 + i).padStart(7, "0")}`;
    const itemCount = 1 + (i % 4);
    const items: { productId: string; quantity: number; price: number; total: number }[] = [];
    let subtotal = 0;
    for (let j = 0; j < itemCount; j++) {
      const p = products[(i * 3 + j) % products.length];
      if (!p) continue;
      const qty = 1 + (j % 3);
      const total = p.price * qty;
      items.push({ productId: p.id, quantity: qty, price: p.price, total });
      subtotal += total;
    }
    const tax = Math.round(subtotal * 0.085 * 100) / 100;
    const discount = i % 4 === 0 ? Math.round(subtotal * 0.1 * 100) / 100 : 0;
    const grandTotal = subtotal + tax - discount;
    const customer = customers[i % customers.length];
    if (!customer) continue;
    await prisma.sale.create({
      data: {
        invoiceNo: invNum,
        customerId: customer.id,
        userId: users[i % users.length].id,
        subtotal,
        tax,
        discount,
        grandTotal,
        paymentMethod: ["CASH", "CREDIT_CARD", "DEBIT_CARD", "MOBILE_PAYMENT"][i % 4],
        status: i < 13 ? "COMPLETED" : "REFUNDED",
        createdAt: day,
        items: { create: items },
      },
    });
  }
  console.log("  ✓ Sales seeded");

  // ── PURCHASE ORDERS ───────────────────────────
  for (let i = 0; i < 8; i++) {
    const day = new Date();
    day.setDate(day.getDate() - (i * 7 + 5));
    const orderNo = `PO-${String(2024001 + i).padStart(7, "0")}`;
    const itemCount = 2 + (i % 3);
    const items: { productId: string; quantity: number; unitCost: number; total: number }[] = [];
    let total = 0;
    for (let j = 0; j < itemCount; j++) {
      const p = products[(i * 2 + j) % products.length];
      if (!p) continue;
      const qty = 10 + j * 5;
      const cost = p.costPrice || p.price * 0.5;
      const itemTotal = Math.round(cost * qty * 100) / 100;
      items.push({ productId: p.id, quantity: qty, unitCost: cost, total: itemTotal });
      total += itemTotal;
    }
    const supplier = suppliers[i % suppliers.length];
    if (!supplier) continue;
    await prisma.purchaseOrder.create({
      data: {
        orderNo,
        supplierId: supplier.id,
        userId: users[0].id,
        status: i < 6 ? "RECEIVED" : "PENDING",
        subtotal: total,
        tax: 0,
        discount: 0,
        total,
        orderedAt: day,
        receivedAt: i < 6 ? new Date(day.getTime() + 86400000 * 5) : undefined,
        items: { create: items },
      },
    });
  }
  console.log("  ✓ Purchase Orders seeded");

  // ── ORDERS ────────────────────────────────────
  for (let i = 0; i < 10; i++) {
    const day = new Date();
    day.setDate(day.getDate() - (i % 20));
    const ordNo = `ORD-${String(2024001 + i).padStart(7, "0")}`;
    const itemCount = 1 + (i % 3);
    const items: { productId: string; quantity: number; price: number; total: number }[] = [];
    let subtotal = 0;
    for (let j = 0; j < itemCount; j++) {
      const p = products[(i * 4 + j) % products.length];
      if (!p) continue;
      const qty = 1;
      items.push({ productId: p.id, quantity: qty, price: p.price, total: p.price });
      subtotal += p.price;
    }
    const tax = Math.round(subtotal * 0.085 * 100) / 100;
    const grandTotal = subtotal + tax;
    const customer = customers[i % customers.length];
    if (!customer) continue;
    await prisma.order.create({
      data: {
        orderNo: ordNo,
        customerId: customer.id,
        status: ["PENDING", "PROCESSING", "SHIPPED", "DELIVERED"][i % 4],
        subtotal,
        tax,
        discount: 0,
        shippingCost: 5.99,
        grandTotal: grandTotal + 5.99,
        paymentMethod: "CREDIT_CARD",
        paymentStatus: "PAID",
        shippingAddress: `${customer.city}, ${customer.state}`,
        orderedAt: day,
        items: { create: items },
      },
    });
  }
  console.log("  ✓ Orders seeded");

  // ── COUPONS ───────────────────────────────────
  const couponData = [
    { code: "WELCOME10", description: "10% off first purchase", type: "PERCENTAGE", value: 10, minPurchase: 0, maxDiscount: 50, usageLimit: 100, usedCount: 23, expiresAt: new Date("2025-12-31") },
    { code: "SUMMER20", description: "20% off supplements", type: "PERCENTAGE", value: 20, minPurchase: 50, maxDiscount: 100, usageLimit: 200, usedCount: 45, expiresAt: new Date("2024-09-30") },
    { code: "FREESHIP", description: "Free shipping over $75", type: "FIXED", value: 5.99, minPurchase: 75, usageLimit: 150, usedCount: 67, expiresAt: new Date("2025-06-30") },
    { code: "VIP50", description: "$50 off yearly membership", type: "FIXED", value: 50, minPurchase: 499, usageLimit: 50, usedCount: 12, expiresAt: new Date("2025-12-31") },
    { code: "PROTEIN15", description: "15% off all protein", type: "PERCENTAGE", value: 15, minPurchase: 30, usageLimit: 100, usedCount: 34, expiresAt: new Date("2025-03-31") },
  ];
  for (const c of couponData) {
    await prisma.coupon.create({ data: c });
  }
  console.log("  ✓ Coupons seeded");

  // ── REWARD POINTS ─────────────────────────────
  for (let i = 0; i < members.length; i++) {
    await prisma.rewardPoint.create({
      data: {
        memberId: members[i].id,
        points: Math.floor(Math.random() * 500) + 100,
        reason: "Membership signup bonus",
        expiredAt: new Date("2025-12-31"),
      },
    });
  }
  console.log("  ✓ Reward Points seeded");

  // ── TRANSFERS ─────────────────────────────────
  for (let i = 0; i < 3; i++) {
    const p = products[i % products.length];
    if (!p) continue;
    await prisma.transfer.create({
      data: {
        transferNo: `TRF-${String(2024001 + i).padStart(7, "0")}`,
        fromBranchId: branches[0].id,
        toBranchId: branches[1].id,
        productId: p.id,
        quantity: 5 * (i + 1),
        status: "COMPLETED",
        sentById: users[0].id,
        receivedById: users[2].id,
        sentAt: new Date(Date.now() - 86400000 * (i + 2)),
        receivedAt: new Date(Date.now() - 86400000 * (i + 1)),
      },
    });
  }
  console.log("  ✓ Transfers seeded");

  // ── EXPENSES ──────────────────────────────────
  const expenseData = [
    { category: "Utilities", amount: 2500.00, description: "Monthly electricity bill", paidTo: "Con Edison", method: "BANK_TRANSFER", expenseDate: new Date("2024-07-01"), branchId: branches[0].id },
    { category: "Rent", amount: 15000.00, description: "Monthly rent - Downtown", paidTo: "NYC Properties LLC", method: "BANK_TRANSFER", expenseDate: new Date("2024-07-01"), branchId: branches[0].id },
    { category: "Maintenance", amount: 850.00, description: "Equipment repair - Treadmill #3", paidTo: "FitFix Services", method: "CREDIT_CARD", expenseDate: new Date("2024-07-05"), branchId: branches[0].id },
    { category: "Supplies", amount: 320.00, description: "Cleaning supplies monthly", paidTo: "CleanCo Supply", method: "CASH", expenseDate: new Date("2024-07-08"), branchId: branches[0].id },
    { category: "Marketing", amount: 2000.00, description: "Social media ads campaign", paidTo: "Meta Ads", method: "CREDIT_CARD", expenseDate: new Date("2024-07-10"), branchId: branches[0].id },
    { category: "Salaries", amount: 45000.00, description: "Monthly payroll", paidTo: "Staff salaries", method: "BANK_TRANSFER", expenseDate: new Date("2024-07-15"), branchId: branches[0].id },
    { category: "Insurance", amount: 1200.00, description: "Monthly liability insurance", paidTo: "AIG Insurance", method: "BANK_TRANSFER", expenseDate: new Date("2024-07-01"), branchId: branches[0].id },
    { category: "Equipment", amount: 3500.00, description: "New dumbbell set 5-50lbs", paidTo: "Rogue Fitness", method: "CREDIT_CARD", expenseDate: new Date("2024-06-20"), branchId: branches[1].id },
    { category: "Software", amount: 299.00, description: "Monthly software license", paidTo: "GymERP Pro", method: "CREDIT_CARD", expenseDate: new Date("2024-07-01") },
    { category: "Water", amount: 150.00, description: "Water cooler service", paidTo: "AquaServe", method: "CASH", expenseDate: new Date("2024-07-03"), branchId: branches[0].id },
  ];
  for (const e of expenseData) {
    await prisma.expense.create({ data: e });
  }
  console.log("  ✓ Expenses seeded");

  // ── INCOME ────────────────────────────────────
  const incomeData = [
    { category: "Memberships", amount: 12500.00, description: "Monthly membership fees", receivedFrom: "Various members", method: "CREDIT_CARD", incomeDate: new Date("2024-07-01"), branchId: branches[0].id },
    { category: "PT Sessions", amount: 3200.00, description: "Personal training revenue", receivedFrom: "Training clients", method: "CREDIT_CARD", incomeDate: new Date("2024-07-15"), branchId: branches[0].id },
    { category: "Store Sales", amount: 5800.00, description: "Supplement & apparel sales", receivedFrom: "Store customers", method: "MIXED", incomeDate: new Date("2024-07-15"), branchId: branches[0].id },
    { category: "Memberships", amount: 8900.00, description: "Monthly membership fees", receivedFrom: "Various members", method: "CREDIT_CARD", incomeDate: new Date("2024-07-01"), branchId: branches[1].id },
    { category: "Store Sales", amount: 3200.00, description: "Supplement sales", receivedFrom: "Store customers", method: "MIXED", incomeDate: new Date("2024-07-15"), branchId: branches[1].id },
    { category: "Class Fees", amount: 1500.00, description: "Group fitness class revenue", receivedFrom: "Class participants", method: "CREDIT_CARD", incomeDate: new Date("2024-07-10"), branchId: branches[0].id },
    { category: "Memberships", amount: 4500.00, description: "Monthly membership fees", receivedFrom: "Various members", method: "CREDIT_CARD", incomeDate: new Date("2024-07-01"), branchId: branches[2].id },
    { category: "Other", amount: 500.00, description: "Smoothie bar revenue", receivedFrom: "Walk-in customers", method: "CASH", incomeDate: new Date("2024-07-14"), branchId: branches[0].id },
  ];
  for (const i of incomeData) {
    await prisma.income.create({ data: i });
  }
  console.log("  ✓ Income seeded");

  // ── PAYROLL ───────────────────────────────────
  const employees = await prisma.employee.findMany();
  for (const emp of employees) {
    if (!emp.salary) continue;
    const tax = Math.round(emp.salary * 0.22 * 100) / 100;
    const netSalary = Math.round((emp.salary - tax) * 100) / 100;
    await prisma.payroll.create({
      data: {
        employeeId: emp.id,
        periodStart: new Date("2024-07-01"),
        periodEnd: new Date("2024-07-31"),
        baseSalary: emp.salary,
        overtime: 0,
        bonuses: emp.salary > 50000 ? 500 : 200,
        deductions: 0,
        tax,
        netSalary: netSalary + (emp.salary > 50000 ? 500 : 200),
        paymentMethod: "BANK_TRANSFER",
        status: "PAID",
        paidAt: new Date("2024-07-31"),
        processedBy: users[0].id,
      },
    });
  }
  console.log("  ✓ Payroll seeded");

  // ── NOTIFICATIONS ─────────────────────────────
  const notificationData = [
    { userId: users[0].id, title: "Welcome to GymERP Pro", message: "Your account has been created successfully.", type: "INFO" },
    { userId: users[0].id, title: "Low Stock Alert", message: "Whey Protein Isolate 2lb is running low (10 remaining).", type: "WARNING", link: "/products" },
    { userId: users[1].id, title: "New Member Registered", message: "Alice Johnson has joined the gym.", type: "SUCCESS", link: "/members" },
    { userId: users[1].id, title: "Payment Received", message: "Membership payment of $499.99 received from Henry Taylor.", type: "SUCCESS", link: "/memberships" },
    { userId: users[4].id, title: "New Session Assigned", message: "You have a new PT session with Eve Davis tomorrow at 10 AM.", type: "INFO", link: "/workouts" },
    { userId: users[5].id, title: "Attendance Report", message: "Today's check-ins: 42 members so far.", type: "INFO" },
    { userId: users[0].id, title: "System Update", message: "System backup completed successfully.", type: "INFO" },
  ];
  for (const n of notificationData) {
    await prisma.notification.create({ data: n });
  }
  console.log("  ✓ Notifications seeded");

  // ── AUDIT LOGS ────────────────────────────────
  await prisma.auditLog.create({ data: { userId: users[0].id, action: "CREATE", entity: "User", entityId: users[0].id, createdAt: new Date("2024-01-01") } });
  await prisma.auditLog.create({ data: { userId: users[0].id, action: "CREATE", entity: "Member", entityId: members[0].id, createdAt: new Date("2024-01-15") } });
  await prisma.auditLog.create({ data: { userId: users[1].id, action: "UPDATE", entity: "Product", entityId: products[0]?.id, oldValue: "{\"stock\":40}", newValue: "{\"stock\":50}", createdAt: new Date("2024-07-10") } });
  console.log("  ✓ Audit Logs seeded");

  // ── ACTIVITY LOGS ─────────────────────────────
  await prisma.activityLog.create({ data: { userId: users[0].id, action: "LOGIN", description: "User logged in from admin panel", createdAt: new Date() } });
  await prisma.activityLog.create({ data: { userId: users[1].id, action: "LOGIN", description: "Manager logged in", createdAt: new Date() } });
  await prisma.activityLog.create({ data: { userId: users[4].id, action: "LOGIN", description: "Trainer logged in", createdAt: new Date() } });
  await prisma.activityLog.create({ data: { userId: users[0].id, action: "EXPORT", description: "Exported member list to CSV", createdAt: new Date(Date.now() - 3600000) } });
  console.log("  ✓ Activity Logs seeded");

  console.log("\n✅ Database seeded successfully!");
  console.log("═══════════════════════════════════════");
  console.log("  Credentials:");
  console.log("  ┌─────────────────┬──────────────────────┐");
  console.log("  │ admin@gym-erp.com │ password123          │");
  console.log("  │ manager@gym-erp.com │ password123        │");
  console.log("  │ trainer@gym-erp.com │ password123       │");
  console.log("  │ staff@gym-erp.com │ password123         │");
  console.log("  └─────────────────┴──────────────────────┘");
  console.log(`  Members: ${await prisma.member.count()}`);
  console.log(`  Products: ${await prisma.product.count()}`);
  console.log(`  Sales: ${await prisma.sale.count()}`);
  console.log(`  Attendance Records: ${await prisma.attendance.count()}`);
  console.log("═══════════════════════════════════════\n");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
