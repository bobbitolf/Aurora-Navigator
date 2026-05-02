import { Navigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";

export function LandingRedirect() {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "admin" || user.role === "superadmin")
    return <Navigate to="/admin" replace />;
  if (user.role === "vendor") return <Navigate to="/vendor" replace />;
  // Customers don't have a portal — show login with a friendly message
  return <Navigate to="/login?role=customer" replace />;
}
