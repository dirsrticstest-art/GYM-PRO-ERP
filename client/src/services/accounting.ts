import { api } from "./api";

export interface Income {
  id: string; category: string; amount: number; description?: string;
  reference?: string; receivedFrom?: string; method: string; status: string;
  incomeDate: string; notes?: string; createdAt: string;
}

export interface Expense {
  id: string; category: string; amount: number; description?: string;
  reference?: string; paidTo?: string; method: string; status: string;
  expenseDate: string; notes?: string; createdAt: string;
}

export interface PayrollRecord {
  id: string; employeeId: string; periodStart: string; periodEnd: string;
  baseSalary: number; overtime: number; bonuses: number; deductions: number; tax: number;
  netSalary: number; paymentMethod: string; status: string; paidAt?: string; notes?: string;
  employee?: { id: string; firstName: string; lastName: string; employeeCode: string };
}

export interface CashBox {
  id: string; openingBalance: number; closingBalance: number;
  totalCashIn: number; totalCashOut: number; status: string;
  openedAt: string; closedAt?: string; notes?: string;
}

export interface BankAccount {
  id: string; name: string; accountNo: string; bankName: string;
  iban?: string; swift?: string; currency: string; balance: number;
  isActive: boolean; _count?: { transactions: number };
}

export interface AccountingDashboard {
  todayRevenue: number; periodIncome: number; periodExpense: number;
  periodSales: number; totalIncome: number; totalExpense: number; netProfit: number;
  cashBalance: number; bankBalance: number;
  membershipRevenue: number; storeRevenue: number;
  expenseByCategory: { category: string; amount: number }[];
  bankAccounts: { id: string; name: string; accountNo: string; bankName: string; balance: number }[];
}

export interface ProfitLoss {
  period: string; totalIncome: number; totalExpense: number; netProfit: number;
  incomeBreakdown: { directIncome: number; salesRevenue: number };
}

export const accountingService = {
  getDashboard(params?: { period?: string }) {
    return api.get("/accounting/dashboard", { params }).then((r) => r.data) as Promise<{ success: boolean; data: AccountingDashboard }>;
  },
  getProfitLoss(params?: { period?: string }) {
    return api.get("/accounting/profit-loss", { params }).then((r) => r.data) as Promise<{ success: boolean; data: ProfitLoss }>;
  },
  getExpenseReport(params?: { period?: string }) {
    return api.get("/accounting/expense-report", { params }).then((r) => r.data) as Promise<{ success: boolean; data: any }>;
  },

  listIncome(params?: any) { return api.get("/accounting/income", { params }).then((r) => r.data) as Promise<any>; },
  getIncome(id: string) { return api.get(`/accounting/income/${id}`).then((r) => r.data) as Promise<any>; },
  createIncome(input: any) { return api.post("/accounting/income", input).then((r) => r.data) as Promise<any>; },
  updateIncome(id: string, input: any) { return api.put(`/accounting/income/${id}`, input).then((r) => r.data) as Promise<any>; },
  deleteIncome(id: string) { return api.delete(`/accounting/income/${id}`).then((r) => r.data) as Promise<any>; },

  listExpenses(params?: any) { return api.get("/accounting/expenses", { params }).then((r) => r.data) as Promise<any>; },
  getExpense(id: string) { return api.get(`/accounting/expenses/${id}`).then((r) => r.data) as Promise<any>; },
  createExpense(input: any) { return api.post("/accounting/expenses", input).then((r) => r.data) as Promise<any>; },
  updateExpense(id: string, input: any) { return api.put(`/accounting/expenses/${id}`, input).then((r) => r.data) as Promise<any>; },
  deleteExpense(id: string) { return api.delete(`/accounting/expenses/${id}`).then((r) => r.data) as Promise<any>; },

  listPayroll(params?: any) { return api.get("/accounting/payroll", { params }).then((r) => r.data) as Promise<any>; },
  createPayroll(input: any) { return api.post("/accounting/payroll", input).then((r) => r.data) as Promise<any>; },
  updatePayroll(id: string, input: any) { return api.put(`/accounting/payroll/${id}`, input).then((r) => r.data) as Promise<any>; },
  deletePayroll(id: string) { return api.delete(`/accounting/payroll/${id}`).then((r) => r.data) as Promise<any>; },

  listCashBoxes() { return api.get("/accounting/cash-boxes").then((r) => r.data) as Promise<any>; },
  openCashBox(input: any) { return api.post("/accounting/cash-boxes", input).then((r) => r.data) as Promise<any>; },
  closeCashBox(id: string, input?: any) { return api.put(`/accounting/cash-boxes/${id}/close`, input || {}).then((r) => r.data) as Promise<any>; },
  addCashTransaction(input: any) { return api.post("/accounting/cash-transactions", input).then((r) => r.data) as Promise<any>; },

  listBankAccounts() { return api.get("/accounting/bank-accounts").then((r) => r.data) as Promise<any>; },
  createBankAccount(input: any) { return api.post("/accounting/bank-accounts", input).then((r) => r.data) as Promise<any>; },
  updateBankAccount(id: string, input: any) { return api.put(`/accounting/bank-accounts/${id}`, input).then((r) => r.data) as Promise<any>; },
  deleteBankAccount(id: string) { return api.delete(`/accounting/bank-accounts/${id}`).then((r) => r.data) as Promise<any>; },
  addBankTransaction(input: any) { return api.post("/accounting/bank-transactions", input).then((r) => r.data) as Promise<any>; },
  listBankTransactions(params?: any) { return api.get("/accounting/bank-transactions", { params }).then((r) => r.data) as Promise<any>; },
};
