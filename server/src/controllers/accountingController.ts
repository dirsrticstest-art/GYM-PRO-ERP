import { Request, Response } from "express";
import { prisma } from "../config/database";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/AppError";
import {
  dateRangeSchema, createIncomeSchema, updateIncomeSchema, incomeQuerySchema,
  createExpenseSchema, updateExpenseSchema, expenseQuerySchema,
  createPayrollSchema, updatePayrollSchema, payrollQuerySchema,
  createCashBoxSchema, cashTransactionSchema, closeCashBoxSchema,
  createBankAccountSchema, updateBankAccountSchema, bankTransactionSchema,
} from "../validators/accountingValidator";

export class AccountingController {
  // ─── DASHBOARD ────────────────────────────────
  public getDashboard = asyncHandler(async (req: Request, res: Response) => {
    const query = dateRangeSchema.parse(req.query);
    const now = new Date();
    let startDate: Date;
    switch (query.period) {
      case "today": startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate()); break;
      case "week": { const d = new Date(now); d.setDate(d.getDate() - d.getDay()); startDate = new Date(d.getFullYear(), d.getMonth(), d.getDate()); break; }
      case "quarter": startDate = new Date(now.getFullYear(), now.getMonth() - 3, 1); break;
      case "year": startDate = new Date(now.getFullYear(), 0, 1); break;
      default: startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const [todaySales, periodIncome, periodExpense, periodSales, memberships, storeSales, totalIncome, totalExpense, expenseByCategory, cashBoxes, bankAccounts] = await Promise.all([
      prisma.sale.aggregate({ where: { deletedAt: null, status: "COMPLETED", createdAt: { gte: todayStart } }, _sum: { grandTotal: true } }),
      prisma.income.aggregate({ where: { deletedAt: null, status: "RECEIVED", incomeDate: { gte: startDate } }, _sum: { amount: true }, _count: true }),
      prisma.expense.aggregate({ where: { deletedAt: null, status: "PAID", expenseDate: { gte: startDate } }, _sum: { amount: true }, _count: true }),
      prisma.sale.aggregate({ where: { deletedAt: null, status: "COMPLETED", createdAt: { gte: startDate } }, _sum: { grandTotal: true }, _count: true }),
      prisma.membershipPayment.aggregate({ where: { deletedAt: null, status: "COMPLETED" }, _sum: { amount: true } }),
      prisma.sale.aggregate({ where: { deletedAt: null, status: "COMPLETED" }, _sum: { grandTotal: true } }),
      prisma.income.aggregate({ where: { deletedAt: null, status: "RECEIVED" }, _sum: { amount: true } }),
      prisma.expense.aggregate({ where: { deletedAt: null, status: "PAID" }, _sum: { amount: true } }),
      prisma.expense.groupBy({ by: ["category"], where: { deletedAt: null, status: "PAID" }, _sum: { amount: true }, orderBy: { _sum: { amount: "desc" } }, take: 10 }),
      prisma.cashBox.findMany({ orderBy: { createdAt: "desc" }, take: 5 }),
      prisma.bankAccount.findMany({ where: { deletedAt: null, isActive: true } }),
    ]);

    const totalInflow = (totalIncome._sum.amount || 0) + (storeSales._sum.grandTotal || 0) + (memberships._sum.amount || 0);
    const netProfit = totalInflow - (totalExpense._sum.amount || 0);
    const cashBalance = cashBoxes.reduce((s, c) => s + (c.status === "OPEN" ? c.closingBalance || c.openingBalance : 0), 0);
    const bankBalance = bankAccounts.reduce((s, b) => s + b.balance, 0);

    res.json({
      success: true,
      data: {
        todayRevenue: todaySales._sum.grandTotal || 0,
        periodIncome: periodIncome._sum.amount || 0,
        periodExpense: periodExpense._sum.amount || 0,
        periodSales: periodSales._sum.grandTotal || 0,
        periodOrderCount: periodSales._count,
        totalIncome: totalInflow,
        totalExpense: totalExpense._sum.amount || 0,
        netProfit,
        cashBalance,
        bankBalance,
        membershipRevenue: memberships._sum.amount || 0,
        storeRevenue: storeSales._sum.grandTotal || 0,
        expenseByCategory: expenseByCategory.map((e) => ({ category: e.category, amount: e._sum.amount || 0 })),
        recentCashBoxes: cashBoxes,
        bankAccounts: bankAccounts.map((b) => ({ id: b.id, name: b.name, accountNo: b.accountNo, bankName: b.bankName, balance: b.balance })),
      },
    });
  });

  // ─── INCOME ───────────────────────────────────
  public listIncome = asyncHandler(async (req: Request, res: Response) => {
    const query = incomeQuerySchema.parse(req.query);
    const { search, category, method, dateFrom, dateTo, page, limit, sortBy, sortOrder } = query;
    const where: any = { deletedAt: null };
    if (search) where.OR = [{ description: { contains: search } }, { receivedFrom: { contains: search } }, { reference: { contains: search } }];
    if (category) where.category = category;
    if (method) where.method = method;
    if (dateFrom || dateTo) { where.incomeDate = {}; if (dateFrom) where.incomeDate.gte = new Date(dateFrom); if (dateTo) where.incomeDate.lte = new Date(dateTo); }
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([prisma.income.findMany({ where, skip, take: limit, orderBy: { [sortBy]: sortOrder } }), prisma.income.count({ where })]);
    res.json({ success: true, data: items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  public getIncome = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const item = await prisma.income.findFirst({ where: { id, deletedAt: null } });
    if (!item) throw new AppError("Income record not found", 404);
    res.json({ success: true, data: item });
  });

  public createIncome = asyncHandler(async (req: Request, res: Response) => {
    const data = createIncomeSchema.parse(req.body);
    const income = await prisma.income.create({ data: { ...data, incomeDate: data.incomeDate ? new Date(data.incomeDate) : new Date() } });
    res.status(201).json({ success: true, data: income });
  });

  public updateIncome = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.income.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Income record not found", 404);
    const data = updateIncomeSchema.parse(req.body);
    const updateData: any = { ...data };
    if (data.incomeDate) updateData.incomeDate = new Date(data.incomeDate);
    const income = await prisma.income.update({ where: { id }, data: updateData });
    res.json({ success: true, data: income });
  });

  public deleteIncome = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.income.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Income record not found", 404);
    await prisma.income.update({ where: { id }, data: { deletedAt: new Date() } });
    res.json({ success: true, message: "Income record deleted" });
  });

  // ─── EXPENSES ─────────────────────────────────
  public listExpenses = asyncHandler(async (req: Request, res: Response) => {
    const query = expenseQuerySchema.parse(req.query);
    const { search, category, method, dateFrom, dateTo, page, limit, sortBy, sortOrder } = query;
    const where: any = { deletedAt: null };
    if (search) where.OR = [{ description: { contains: search } }, { paidTo: { contains: search } }, { reference: { contains: search } }];
    if (category) where.category = category;
    if (method) where.method = method;
    if (dateFrom || dateTo) { where.expenseDate = {}; if (dateFrom) where.expenseDate.gte = new Date(dateFrom); if (dateTo) where.expenseDate.lte = new Date(dateTo); }
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([prisma.expense.findMany({ where, skip, take: limit, orderBy: { [sortBy]: sortOrder } }), prisma.expense.count({ where })]);
    res.json({ success: true, data: items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  public getExpense = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const item = await prisma.expense.findFirst({ where: { id, deletedAt: null } });
    if (!item) throw new AppError("Expense not found", 404);
    res.json({ success: true, data: item });
  });

  public createExpense = asyncHandler(async (req: Request, res: Response) => {
    const data = createExpenseSchema.parse(req.body);
    const expense = await prisma.expense.create({ data: { ...data, expenseDate: data.expenseDate ? new Date(data.expenseDate) : new Date() } });
    res.status(201).json({ success: true, data: expense });
  });

  public updateExpense = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.expense.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Expense not found", 404);
    const data = updateExpenseSchema.parse(req.body);
    const updateData: any = { ...data };
    if (data.expenseDate) updateData.expenseDate = new Date(data.expenseDate);
    const expense = await prisma.expense.update({ where: { id }, data: updateData });
    res.json({ success: true, data: expense });
  });

  public deleteExpense = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.expense.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Expense not found", 404);
    await prisma.expense.update({ where: { id }, data: { deletedAt: new Date() } });
    res.json({ success: true, message: "Expense deleted" });
  });

  // ─── PAYROLL ──────────────────────────────────
  public listPayroll = asyncHandler(async (req: Request, res: Response) => {
    const query = payrollQuerySchema.parse(req.query);
    const { employeeId, status, dateFrom, dateTo, page, limit } = query;
    const where: any = { deletedAt: null };
    if (employeeId) where.employeeId = employeeId;
    if (status) where.status = status;
    if (dateFrom || dateTo) { where.periodStart = {}; if (dateFrom) where.periodStart.gte = new Date(dateFrom); if (dateTo) where.periodStart.lte = new Date(dateTo); }
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      prisma.payroll.findMany({ where, skip, take: limit, orderBy: { periodStart: "desc" }, include: { employee: { select: { id: true, firstName: true, lastName: true, employeeCode: true } } } }),
      prisma.payroll.count({ where }),
    ]);
    res.json({ success: true, data: items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  });

  public createPayroll = asyncHandler(async (req: Request, res: Response) => {
    const data = createPayrollSchema.parse(req.body);
    const employee = await prisma.employee.findFirst({ where: { id: data.employeeId, deletedAt: null } });
    if (!employee) throw new AppError("Employee not found", 404);
    const netSalary = data.baseSalary + data.overtime + data.bonuses - data.deductions - data.tax;
    const payroll = await prisma.payroll.create({ data: { employeeId: data.employeeId, periodStart: new Date(data.periodStart), periodEnd: new Date(data.periodEnd), baseSalary: data.baseSalary, overtime: data.overtime, bonuses: data.bonuses, deductions: data.deductions, tax: data.tax, netSalary, paymentMethod: data.paymentMethod, notes: data.notes } });
    res.status(201).json({ success: true, data: payroll });
  });

  public updatePayroll = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.payroll.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Payroll record not found", 404);
    const data = updatePayrollSchema.parse(req.body);
    const updateData: any = { ...data };
    if (data.paidAt) updateData.paidAt = new Date(data.paidAt);
    if (data.status === "PAID" && !existing.paidAt) updateData.paidAt = new Date();
    const payroll = await prisma.payroll.update({ where: { id }, data: updateData });
    res.json({ success: true, data: payroll });
  });

  public deletePayroll = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.payroll.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Payroll record not found", 404);
    await prisma.payroll.update({ where: { id }, data: { deletedAt: new Date() } });
    res.json({ success: true, message: "Payroll record deleted" });
  });

  // ─── CASH BOX ─────────────────────────────────
  public openCashBox = asyncHandler(async (req: Request, res: Response) => {
    const data = createCashBoxSchema.parse(req.body);
    const userId = (req as any).user?.userId;
    const cashBox = await prisma.cashBox.create({ data: { ...data, openingBalance: data.openingBalance, openedBy: userId } });
    res.status(201).json({ success: true, data: cashBox });
  });

  public closeCashBox = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const data = closeCashBoxSchema.parse(req.body);
    const userId = (req as any).user?.userId;
    const box = await prisma.cashBox.findFirst({ where: { id, status: "OPEN" } });
    if (!box) throw new AppError("Open cash box not found", 404);
    const transactions = await prisma.cashTransaction.findMany({ where: { cashBoxId: id } });
    const cashIn = transactions.filter((t) => t.type === "IN").reduce((s, t) => s + t.amount, 0);
    const cashOut = transactions.filter((t) => t.type === "OUT").reduce((s, t) => s + t.amount, 0);
    const closingBalance = box.openingBalance + cashIn - cashOut;
    const updated = await prisma.cashBox.update({ where: { id }, data: { status: "CLOSED", closedAt: new Date(), closedBy: userId, closingBalance, totalCashIn: cashIn, totalCashOut: cashOut, notes: data.notes || box.notes } });
    res.json({ success: true, data: updated });
  });

  public listCashBoxes = asyncHandler(async (req: Request, res: Response) => {
    const items = await prisma.cashBox.findMany({ orderBy: { createdAt: "desc" }, take: 20 });
    res.json({ success: true, data: items });
  });

  public addCashTransaction = asyncHandler(async (req: Request, res: Response) => {
    const data = cashTransactionSchema.parse(req.body);
    const box = await prisma.cashBox.findFirst({ where: { id: data.cashBoxId, status: "OPEN" } });
    if (!box) throw new AppError("Open cash box not found. Open a cash box first.", 400);
    if (data.type === "OUT") {
      const totalOut = await prisma.cashTransaction.aggregate({ where: { cashBoxId: data.cashBoxId, type: "OUT" }, _sum: { amount: true } });
      const totalIn = await prisma.cashTransaction.aggregate({ where: { cashBoxId: data.cashBoxId, type: "IN" }, _sum: { amount: true } });
      const currentBalance = box.openingBalance + (totalIn._sum.amount || 0) - (totalOut._sum.amount || 0);
      if (data.amount > currentBalance) throw new AppError("Insufficient cash balance", 400);
    }
    const transaction = await prisma.cashTransaction.create({ data: { ...data, userId: (req as any).user?.userId } });
    res.status(201).json({ success: true, data: transaction });
  });

  // ─── BANK ACCOUNTS ────────────────────────────
  public listBankAccounts = asyncHandler(async (req: Request, res: Response) => {
    const items = await prisma.bankAccount.findMany({ where: { deletedAt: null }, include: { _count: { select: { transactions: true } } }, orderBy: { name: "asc" } });
    res.json({ success: true, data: items });
  });

  public createBankAccount = asyncHandler(async (req: Request, res: Response) => {
    const data = createBankAccountSchema.parse(req.body);
    const existing = await prisma.bankAccount.findUnique({ where: { accountNo: data.accountNo } });
    if (existing) throw new AppError("Account number already exists", 409);
    const account = await prisma.bankAccount.create({ data });
    res.status(201).json({ success: true, data: account });
  });

  public updateBankAccount = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.bankAccount.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Bank account not found", 404);
    const data = updateBankAccountSchema.parse(req.body);
    if (data.accountNo && data.accountNo !== existing.accountNo) {
      const dup = await prisma.bankAccount.findUnique({ where: { accountNo: data.accountNo } });
      if (dup) throw new AppError("Account number already in use", 409);
    }
    const account = await prisma.bankAccount.update({ where: { id }, data });
    res.json({ success: true, data: account });
  });

  public deleteBankAccount = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const existing = await prisma.bankAccount.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError("Bank account not found", 404);
    await prisma.bankAccount.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
    res.json({ success: true, message: "Bank account deleted" });
  });

  public addBankTransaction = asyncHandler(async (req: Request, res: Response) => {
    const data = bankTransactionSchema.parse(req.body);
    const account = await prisma.bankAccount.findFirst({ where: { id: data.accountId, deletedAt: null } });
    if (!account) throw new AppError("Bank account not found", 404);
    if (data.type === "WITHDRAWAL" && data.amount > account.balance) throw new AppError("Insufficient balance", 400);
    const balanceBefore = account.balance;
    const balanceAfter = data.type === "DEPOSIT" ? account.balance + data.amount : account.balance - data.amount;
    const transaction = await prisma.$transaction(async (tx) => {
      await tx.bankAccount.update({ where: { id: data.accountId }, data: { balance: balanceAfter } });
      return tx.bankTransaction.create({ data: { accountId: data.accountId, type: data.type, amount: data.amount, balanceBefore, balanceAfter, reference: data.reference, description: data.description, userId: (req as any).user?.userId } });
    });
    res.status(201).json({ success: true, data: transaction });
  });

  public listBankTransactions = asyncHandler(async (req: Request, res: Response) => {
    const { accountId, page = "1", limit = "20" } = req.query;
    const where: any = {};
    if (accountId) where.accountId = accountId;
    const p = parseInt(page as string, 10);
    const l = parseInt(limit as string, 10);
    const [items, total] = await Promise.all([
      prisma.bankTransaction.findMany({ where, orderBy: { createdAt: "desc" }, skip: (p - 1) * l, take: l }),
      prisma.bankTransaction.count({ where }),
    ]);
    res.json({ success: true, data: items, pagination: { page: p, limit: l, total, totalPages: Math.ceil(total / l) } });
  });

  // ─── REPORTS ──────────────────────────────────
  public getProfitLoss = asyncHandler(async (req: Request, res: Response) => {
    const query = dateRangeSchema.parse(req.query);
    const now = new Date();
    let startDate: Date;
    switch (query.period) {
      case "today": startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate()); break;
      case "week": { const d = new Date(now); d.setDate(d.getDate() - d.getDay()); startDate = new Date(d.getFullYear(), d.getMonth(), d.getDate()); break; }
      case "quarter": startDate = new Date(now.getFullYear(), now.getMonth() - 3, 1); break;
      case "year": startDate = new Date(now.getFullYear(), 0, 1); break;
      default: startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }
    const [income, expense, sales] = await Promise.all([
      prisma.income.aggregate({ where: { deletedAt: null, status: "RECEIVED", incomeDate: { gte: startDate } }, _sum: { amount: true } }),
      prisma.expense.aggregate({ where: { deletedAt: null, status: "PAID", expenseDate: { gte: startDate } }, _sum: { amount: true } }),
      prisma.sale.aggregate({ where: { deletedAt: null, status: "COMPLETED", createdAt: { gte: startDate } }, _sum: { grandTotal: true } }),
    ]);
    const totalIncome = (income._sum.amount || 0) + (sales._sum.grandTotal || 0);
    const totalExpense = expense._sum.amount || 0;
    res.json({ success: true, data: { period: query.period, totalIncome, totalExpense, netProfit: totalIncome - totalExpense, incomeBreakdown: { directIncome: income._sum.amount || 0, salesRevenue: sales._sum.grandTotal || 0 } } });
  });

  public getExpenseReport = asyncHandler(async (req: Request, res: Response) => {
    const query = dateRangeSchema.parse(req.query);
    const now = new Date();
    let startDate: Date;
    switch (query.period) {
      case "today": startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate()); break;
      case "week": { const d = new Date(now); d.setDate(d.getDate() - d.getDay()); startDate = new Date(d.getFullYear(), d.getMonth(), d.getDate()); break; }
      case "quarter": startDate = new Date(now.getFullYear(), now.getMonth() - 3, 1); break;
      case "year": startDate = new Date(now.getFullYear(), 0, 1); break;
      default: startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }
    const expense = await prisma.expense.findMany({ where: { deletedAt: null, status: "PAID", expenseDate: { gte: startDate } }, orderBy: { expenseDate: "desc" } });
    const byCategory = await prisma.expense.groupBy({ by: ["category"], where: { deletedAt: null, status: "PAID", expenseDate: { gte: startDate } }, _sum: { amount: true }, _count: true, orderBy: { _sum: { amount: "desc" } } });
    res.json({ success: true, data: { period: query.period, total: expense.reduce((s, e) => s + e.amount, 0), count: expense.length, records: expense, byCategory } });
  });
}
