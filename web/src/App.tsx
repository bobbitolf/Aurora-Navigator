import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./lib/auth";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { VendorLayout } from "./pages/vendor/VendorLayout";
import { VendorHomePage } from "./pages/vendor/VendorHomePage";
import { VendorListingsPage } from "./pages/vendor/VendorListingsPage";
import { VendorBookingsPage } from "./pages/vendor/VendorBookingsPage";
import { VendorPayoutsPage } from "./pages/vendor/VendorPayoutsPage";
import { VendorReviewsPage } from "./pages/vendor/VendorReviewsPage";
import { VendorSettingsPage } from "./pages/vendor/VendorSettingsPage";
import { AdminLayout } from "./pages/admin/AdminLayout";
import { AdminHomePage } from "./pages/admin/AdminHomePage";
import { AdminUsersPage } from "./pages/admin/AdminUsersPage";
import { AdminVendorsPage } from "./pages/admin/AdminVendorsPage";
import { AdminListingsPage } from "./pages/admin/AdminListingsPage";
import { AdminBookingsPage } from "./pages/admin/AdminBookingsPage";
import { AdminCompliancePage } from "./pages/admin/AdminCompliancePage";
import { AdminAuditLogPage } from "./pages/admin/AdminAuditLogPage";
import { AdminSuppliersPage } from "./pages/admin/AdminSuppliersPage";
import { AdminFleetPage } from "./pages/admin/AdminFleetPage";
import { AdminShopPage } from "./pages/admin/AdminShopPage";
import { LandingRedirect } from "./components/LandingRedirect";

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/become-a-vendor" element={<Navigate to="/register" replace />} />

        <Route
          path="/vendor"
          element={
            <ProtectedRoute roles={["vendor"]}>
              <VendorLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<VendorHomePage />} />
          <Route path="listings" element={<VendorListingsPage />} />
          <Route path="bookings" element={<VendorBookingsPage />} />
          <Route path="payouts" element={<VendorPayoutsPage />} />
          <Route path="reviews" element={<VendorReviewsPage />} />
          <Route path="settings" element={<VendorSettingsPage />} />
        </Route>

        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={["admin", "superadmin"]}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminHomePage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="vendors" element={<AdminVendorsPage />} />
          <Route path="listings" element={<AdminListingsPage />} />
          <Route path="bookings" element={<AdminBookingsPage />} />
          <Route path="suppliers" element={<AdminSuppliersPage />} />
          <Route path="fleet" element={<AdminFleetPage />} />
          <Route path="shop" element={<AdminShopPage />} />
          <Route path="compliance" element={<AdminCompliancePage />} />
          <Route path="audit-log" element={<AdminAuditLogPage />} />
        </Route>

        <Route path="/" element={<LandingRedirect />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
