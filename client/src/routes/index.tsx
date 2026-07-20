import { createBrowserRouter } from "react-router-dom";
import { lazy, Suspense } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { Loader2 } from "lucide-react";

const LazyPage = (importFn: () => Promise<any>, exportName = "default") => {
  const LazyComponent = lazy(async () => {
    const mod = await importFn();
    return { default: mod[exportName] || mod.default };
  });
  return (props: any) => (
    <Suspense fallback={<div className="flex items-center justify-center min-h-[60vh]"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>}>
      <LazyComponent {...props} />
    </Suspense>
  );
};

const LoginPage = LazyPage(() => import("@/pages/auth/LoginPage"), "LoginPage");
const ForgotPasswordPage = LazyPage(() => import("@/pages/auth/ForgotPasswordPage"), "ForgotPasswordPage");
const ResetPasswordPage = LazyPage(() => import("@/pages/auth/ResetPasswordPage"), "ResetPasswordPage");
const ChangePasswordPage = LazyPage(() => import("@/pages/auth/ChangePasswordPage"), "ChangePasswordPage");
const ProfilePage = LazyPage(() => import("@/pages/auth/ProfilePage"), "ProfilePage");
const DashboardPage = LazyPage(() => import("@/pages/Dashboard"), "DashboardPage");
const MembersPage = LazyPage(() => import("@/pages/Members"), "MembersPage");
const MemberAddPage = LazyPage(() => import("@/pages/MemberAdd"), "MemberAddPage");
const MemberEditPage = LazyPage(() => import("@/pages/MemberEdit"), "MemberEditPage");
const MemberProfilePage = LazyPage(() => import("@/pages/MemberProfile"), "MemberProfilePage");
const MembershipsPage = LazyPage(() => import("@/pages/Memberships"), "MembershipsPage");
const MembershipPlansPage = LazyPage(() => import("@/pages/MembershipPlans"), "MembershipPlansPage");
const MembershipDetailPage = LazyPage(() => import("@/pages/MembershipDetail"), "MembershipDetailPage");
const NewMembershipPage = LazyPage(() => import("@/pages/NewMembership"), "NewMembershipPage");
const CouponsPage = LazyPage(() => import("@/pages/Coupons"), "CouponsPage");
const AttendancePage = LazyPage(() => import("@/pages/Attendance"), "AttendancePage");
const AttendanceDetailPage = LazyPage(() => import("@/pages/AttendanceDetail"), "AttendanceDetailPage");
const TrainersPage = LazyPage(() => import("@/pages/Trainers"), "TrainersPage");
const TrainerProfilePage = LazyPage(() => import("@/pages/TrainerProfile"), "TrainerProfilePage");
const ClassesPage = LazyPage(() => import("@/pages/Classes"), "ClassesPage");
const ClassDetailPage = LazyPage(() => import("@/pages/ClassDetail"), "ClassDetailPage");
const WorkoutsPage = LazyPage(() => import("@/pages/Workouts"), "WorkoutsPage");
const StorePage = LazyPage(() => import("@/pages/Store"), "StorePage");
const ProductsPage = LazyPage(() => import("@/pages/Products"), "ProductsPage");
const SalesPage = LazyPage(() => import("@/pages/Sales"), "SalesPage");
const SaleDetailPage = LazyPage(() => import("@/pages/SaleDetail"), "SaleDetailPage");
const CustomersPage = LazyPage(() => import("@/pages/Customers"), "CustomersPage");
const CustomerDetailPage = LazyPage(() => import("@/pages/CustomerDetail"), "CustomerDetailPage");
const POSPage = LazyPage(() => import("@/pages/POS"), "POSPage");
const InventoryPage = LazyPage(() => import("@/pages/Inventory"), "InventoryPage");
const WarehousesPage = LazyPage(() => import("@/pages/Warehouses"), "WarehousesPage");
const WarehouseDetailPage = LazyPage(() => import("@/pages/WarehouseDetail"), "WarehouseDetailPage");
const InventoryItemsPage = LazyPage(() => import("@/pages/InventoryItems"), "InventoryItemsPage");
const InventoryTransfersPage = LazyPage(() => import("@/pages/InventoryTransfers"), "InventoryTransfersPage");
const InventoryMovementsPage = LazyPage(() => import("@/pages/InventoryMovements"), "InventoryMovementsPage");
const ProcurementPage = LazyPage(() => import("@/pages/Procurement"), "ProcurementPage");
const SuppliersPage = LazyPage(() => import("@/pages/Suppliers"), "SuppliersPage");
const PurchaseOrdersPage = LazyPage(() => import("@/pages/PurchaseOrders"), "PurchaseOrdersPage");
const NewPurchaseOrderPage = LazyPage(() => import("@/pages/NewPurchaseOrder"), "NewPurchaseOrderPage");
const PurchaseOrderDetailPage = LazyPage(() => import("@/pages/PurchaseOrderDetail"), "PurchaseOrderDetailPage");
const AccountingPage = LazyPage(() => import("@/pages/Accounting"), "AccountingPage");
const IncomesPage = LazyPage(() => import("@/pages/Incomes"), "IncomesPage");
const CRMPage = LazyPage(() => import("@/pages/CRM"), "CRMPage");
const ShopPage = LazyPage(() => import("@/pages/Shop"), "ShopPage");
const AIPage = LazyPage(() => import("@/pages/AI"), "AIPage");
const TenantPage = LazyPage(() => import("@/pages/Tenant"), "TenantPage");
const SecurityPage = LazyPage(() => import("@/pages/Security"), "SecurityPage");
const ReportsPage = LazyPage(() => import("@/pages/Reports"), "ReportsPage");
const SettingsPage = LazyPage(() => import("@/pages/Settings"), "SettingsPage");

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
      { path: "ai", element: <AIPage /> },
      { path: "tenant", element: <TenantPage /> },
      { path: "security", element: <SecurityPage /> },
      { path: "reports", element: <ReportsPage /> },
      { path: "settings", element: <SettingsPage /> },
    ],
  },
]);
