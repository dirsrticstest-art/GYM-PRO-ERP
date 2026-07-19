import { z } from "zod";

export const dateRangeSchema = z.object({
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  period: z.enum(["today", "week", "month", "quarter", "year"]).optional().default("month"),
});

export const createIncomeSchema = z.object({
  category: z.string().min(1, "Category is required"),
  amount: z.number().positive("Amount must be positive"),
  description: z.string().optional().nullable(),
  reference: z.string().optional().nullable(),
  receivedFrom: z.string().optional().nullable(),
  method: z.enum(["CASH", "BANK_TRANSFER", "VISA", "WALLET", "CHEQUE"]).optional().default("CASH"),
  status: z.enum(["RECEIVED", "PENDING", "CANCELLED"]).optional().default("RECEIVED"),
  incomeDate: z.string().optional(),
  notes: z.string().optional().nullable(),
});

export const updateIncomeSchema = createIncomeSchema.partial();

export const incomeQuerySchema = z.object({
  search: z.string().optional(),
  category: z.string().optional(),
  method: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  sortBy: z.string().optional().default("incomeDate"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

export const createExpenseSchema = z.object({
  category: z.string().min(1, "Category is required"),
  amount: z.number().positive("Amount must be positive"),
  description: z.string().optional().nullable(),
  reference: z.string().optional().nullable(),
  paidTo: z.string().optional().nullable(),
  method: z.enum(["CASH", "BANK_TRANSFER", "VISA", "CHEQUE"]).optional().default("CASH"),
  status: z.enum(["PAID", "PENDING", "CANCELLED"]).optional().default("PAID"),
  expenseDate: z.string().optional(),
  notes: z.string().optional().nullable(),
});

export const updateExpenseSchema = createExpenseSchema.partial();

export const expenseQuerySchema = z.object({
  search: z.string().optional(),
  category: z.string().optional(),
  method: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
  sortBy: z.string().optional().default("expenseDate"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

export const createPayrollSchema = z.object({
  employeeId: z.string().min(1, "Employee is required"),
  periodStart: z.string().min(1),
  periodEnd: z.string().min(1),
  baseSalary: z.number().positive(),
  overtime: z.number().min(0).optional().default(0),
  bonuses: z.number().min(0).optional().default(0),
  deductions: z.number().min(0).optional().default(0),
  tax: z.number().min(0).optional().default(0),
  paymentMethod: z.enum(["CASH", "BANK_TRANSFER", "VISA", "CHEQUE"]).optional().default("BANK_TRANSFER"),
  notes: z.string().optional().nullable(),
});

export const updatePayrollSchema = z.object({
  overtime: z.number().min(0).optional(),
  bonuses: z.number().min(0).optional(),
  deductions: z.number().min(0).optional(),
  tax: z.number().min(0).optional(),
  paymentMethod: z.enum(["CASH", "BANK_TRANSFER", "VISA", "CHEQUE"]).optional(),
  status: z.enum(["PENDING", "PAID", "CANCELLED"]).optional(),
  paidAt: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const payrollQuerySchema = z.object({
  employeeId: z.string().optional(),
  status: z.string().optional(),
  dateFrom: z.string().optional(),
  dateTo: z.string().optional(),
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().positive().max(100).optional().default(20),
});

export const createCashBoxSchema = z.object({
  branchId: z.string().optional().nullable(),
  openingBalance: z.number().min(0).optional().default(0),
  notes: z.string().optional().nullable(),
});

export const cashTransactionSchema = z.object({
  cashBoxId: z.string().min(1),
  type: z.enum(["IN", "OUT"]),
  amount: z.number().positive(),
  category: z.string().optional().nullable(),
  reference: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

export const closeCashBoxSchema = z.object({
  notes: z.string().optional().nullable(),
});

export const createBankAccountSchema = z.object({
  name: z.string().min(1, "Name is required"),
  accountNo: z.string().min(1, "Account number is required"),
  bankName: z.string().min(1, "Bank name is required"),
  branchName: z.string().optional().nullable(),
  iban: z.string().optional().nullable(),
  swift: z.string().optional().nullable(),
  currency: z.string().optional().default("USD"),
  balance: z.number().min(0).optional().default(0),
  notes: z.string().optional().nullable(),
});

export const updateBankAccountSchema = createBankAccountSchema.partial();

export const bankTransactionSchema = z.object({
  accountId: z.string().min(1),
  type: z.enum(["DEPOSIT", "WITHDRAWAL", "TRANSFER"]),
  amount: z.number().positive(),
  reference: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
});

export type CreateIncomeInput = z.infer<typeof createIncomeSchema>;
export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type CreatePayrollInput = z.infer<typeof createPayrollSchema>;
export type CreateCashBoxInput = z.infer<typeof createCashBoxSchema>;
export type CreateBankAccountInput = z.infer<typeof createBankAccountSchema>;
