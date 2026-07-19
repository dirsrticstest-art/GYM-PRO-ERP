import { createBrowserRouter } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { LoginPage } from "@/pages/auth/LoginPage";
import { ForgotPasswordPage } from "@/pages/auth/ForgotPasswordPage";
import { ResetPasswordPage } from "@/pages/auth/ResetPasswordPage";
import { ChangePasswordPage } from "@/pages/auth/ChangePasswordPage";
import { ProfilePage } from "@/pages/auth/ProfilePage";
import { DashboardPage } from "@/pages/Dashboard";
import { MembersPage } from "@/pages/Members";
import { MemberAddPage } from "@/pages/MemberAdd";
import { MemberEditPage } from "@/pages/MemberEdit";
import { MemberProfilePage } from "@/pages/MemberProfile";
import { MembershipsPage } from "@/pages/Memberships";
import { MembershipPlansPage } from "@/pages/MembershipPlans";
import { MembershipDetailPage } from "@/pages/MembershipDetail";
import { NewMembershipPage } from "@/pages/NewMembership";
import { CouponsPage } from "@/pages/Coupons";
import { AttendancePage } from "@/pages/Attendance";
import { AttendanceDetailPage } from "@/pages/AttendanceDetail";
import { TrainersPage } from "@/pages/Trainers";
import { TrainerProfilePage } from "@/pages/TrainerProfile";
import { ClassesPage } from "@/pages/Classes";
import { ClassDetailPage } from "@/pages/ClassDetail";
import { WorkoutsPage } from "@/pages/Workouts";
import { StorePage } from "@/pages/Store";
import { ProductsPage } from "@/pages/Products";
import { SalesPage } from "@/pages/Sales";
import { SaleDetailPage } from "@/pages/SaleDetail";
import { CustomersPage } from "@/pages/Customers";
import { CustomerDetailPage } from "@/pages/CustomerDetail";
import { POSPage } from "@/pages/POS";
import { InventoryPage } from "@/pages/Inventory";
import { WarehousesPage } from "@/pages/Warehouses";
import { WarehouseDetailPage } from "@/pages/WarehouseDetail";
import { InventoryItemsPage } from "@/pages/InventoryItems";
import { InventoryTransfersPage } from "@/pages/InventoryTransfers";
import { InventoryMovementsPage } from "@/pages/InventoryMovements";
import { ProcurementPage } from "@/pages/Procurement";
import { SuppliersPage } from "@/pages/Suppliers";
import { PurchaseOrdersPage } from "@/pages/PurchaseOrders";
import { NewPurchaseOrderPage } from "@/pages/NewPurchaseOrder";
import { PurchaseOrderDetailPage } from "@/pages/PurchaseOrderDetail";
import { AccountingPage } from "@/pages/Accounting";
import { IncomesPage } from "@/pages/Incomes";
import { CRMPage } from "@/pages/CRM";
import { ShopPage } from "@/pages/Shop";
import { ReportsPage } from "@/pages/Reports";
import { SettingsPage } from "@/pages/Settings";

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/forgot-password",
    element: <ForgotPasswordPage />,
  },
  {
    path: "/reset-password",
    element: <ResetPasswordPage />,
  },
  {
    path: "/",
    element: (
      <ProtectedRoute>
        <AppLayout />
      </ProtectedRoute>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "profile", element: <ProfilePage /> },
      { path: "change-password", element: <ChangePasswordPage /> },
      { path: "members", element: <MembersPage /> },
      { path: "members/new", element: <MemberAddPage /> },
      { path: "members/:id", element: <MemberProfilePage /> },
      { path: "members/:id/edit", element: <MemberEditPage /> },
      { path: "memberships", element: <MembershipsPage /> },
      { path: "memberships/new", element: <NewMembershipPage /> },
      { path: "memberships/:id", element: <MembershipDetailPage /> },
      { path: "membership-plans", element: <MembershipPlansPage /> },
      { path: "coupons", element: <CouponsPage /> },
      { path: "attendance", element: <AttendancePage /> },
      { path: "attendance/:id", element: <AttendanceDetailPage /> },
      { path: "trainers", element: <TrainersPage /> },
      { path: "trainers/:id", element: <TrainerProfilePage /> },
      { path: "classes", element: <ClassesPage /> },
      { path: "classes/:id", element: <ClassDetailPage /> },
      { path: "workouts", element: <WorkoutsPage /> },
      { path: "pos", element: <POSPage /> },
      { path: "store", element: <StorePage /> },
      { path: "products", element: <ProductsPage /> },
      { path: "sales", element: <SalesPage /> },
      { path: "sales/:id", element: <SaleDetailPage /> },
      { path: "customers", element: <CustomersPage /> },
      { path: "customers/:id", element: <CustomerDetailPage /> },
      { path: "inventory", element: <InventoryPage /> },
      { path: "warehouses", element: <WarehousesPage /> },
      { path: "warehouses/:id", element: <WarehouseDetailPage /> },
      { path: "inventory/items", element: <InventoryItemsPage /> },
      { path: "inventory/transfers", element: <InventoryTransfersPage /> },
      { path: "inventory/movements", element: <InventoryMovementsPage /> },
      { path: "procurement", element: <ProcurementPage /> },
      { path: "procurement/suppliers", element: <SuppliersPage /> },
      { path: "procurement/orders", element: <PurchaseOrdersPage /> },
      { path: "procurement/orders/new", element: <NewPurchaseOrderPage /> },
      { path: "procurement/orders/:id", element: <PurchaseOrderDetailPage /> },
      { path: "accounting", element: <AccountingPage /> },
      { path: "accounting/income", element: <IncomesPage /> },
      { path: "crm", element: <CRMPage /> },
      { path: "shop", element: <ShopPage /> },
      { path: "reports", element: <ReportsPage /> },
      { path: "settings", element: <SettingsPage /> },
    ],
  },
]);
