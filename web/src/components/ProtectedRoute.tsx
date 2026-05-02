import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import type { UserRole } from "@/lib/types";

interface Props {
  roles: UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({ roles, children }: Props) {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-aurora-green border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to={`/login?next=${encodeURIComponent(location.pathname)}`}
        replace
      />
    );
  }

  if (!roles.includes(user.role)) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 px-6 text-center">
        <h1 className="text-2xl font-bold">Access denied</h1>
        <p className="text-frost">
          Your account ({user.email}, role: <b>{user.role}</b>) does not have
          access to this portal.
        </p>
        <a className="btn-primary mt-3" href="/login">
          Sign in with another account
        </a>
      </div>
    );
  }

  return <>{children}</>;
}
