import { Router } from "express";
import { AccountingController } from "../controllers/accountingController";
import { authenticate } from "../middlewares/auth";
import { validate } from "../utils/validate";
import {
  dateRangeSchema, createIncomeSchema, updateIncomeSchema, incomeQuerySchema,
  createExpenseSchema, updateExpenseSchema, expenseQuerySchema,
  createPayrollSchema, updatePayrollSchema, payrollQuerySchema,
  createCashBoxSchema, cashTransactionSchema, closeCashBoxSchema,
  createBankAccountSchema, updateBankAccountSchema, bankTransactionSchema,
} from "../validators/accountingValidator";

const router = Router();
const c = new AccountingController();

router.use(authenticate);

router.get("/dashboard", validate(dateRangeSchema, "query"), c.getDashboard);
router.get("/profit-loss", validate(dateRangeSchema, "query"), c.getProfitLoss);
router.get("/expense-report", validate(dateRangeSchema, "query"), c.getExpenseReport);

router.get("/income", validate(incomeQuerySchema, "query"), c.listIncome);
router.post("/income", validate(createIncomeSchema), c.createIncome);
router.get("/income/:id", c.getIncome);
router.put("/income/:id", validate(updateIncomeSchema), c.updateIncome);
router.delete("/income/:id", c.deleteIncome);

router.get("/expenses", validate(expenseQuerySchema, "query"), c.listExpenses);
router.post("/expenses", validate(createExpenseSchema), c.createExpense);
router.get("/expenses/:id", c.getExpense);
router.put("/expenses/:id", validate(updateExpenseSchema), c.updateExpense);
router.delete("/expenses/:id", c.deleteExpense);

router.get("/payroll", validate(payrollQuerySchema, "query"), c.listPayroll);
router.post("/payroll", validate(createPayrollSchema), c.createPayroll);
router.put("/payroll/:id", validate(updatePayrollSchema), c.updatePayroll);
router.delete("/payroll/:id", c.deletePayroll);

router.get("/cash-boxes", c.listCashBoxes);
router.post("/cash-boxes", validate(createCashBoxSchema), c.openCashBox);
router.put("/cash-boxes/:id/close", validate(closeCashBoxSchema), c.closeCashBox);
router.post("/cash-transactions", validate(cashTransactionSchema), c.addCashTransaction);

router.get("/bank-accounts", c.listBankAccounts);
router.post("/bank-accounts", validate(createBankAccountSchema), c.createBankAccount);
router.put("/bank-accounts/:id", validate(updateBankAccountSchema), c.updateBankAccount);
router.delete("/bank-accounts/:id", c.deleteBankAccount);
router.get("/bank-transactions", c.listBankTransactions);
router.post("/bank-transactions", validate(bankTransactionSchema), c.addBankTransaction);

export { router as accountingRouter };
