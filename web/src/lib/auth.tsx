import {
  createContext,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { api } from "./api";
import type { PortalUser, UserRole } from "./types";

interface AuthContextValue {
  user: PortalUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<PortalUser>;
  logout: () => Promise<void>;
  hasRole: (...roles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const meQuery = useQuery({
    queryKey: ["/api/auth/me"],
    queryFn: async () => {
      try {
        const data = await api.get<{ user: PortalUser | null }>(
          "/api/auth/me",
        );
        return data.user ?? null;
      } catch (err) {
        if ((err as { status?: number }).status === 401) return null;
        throw err;
      }
    },
    staleTime: 60_000,
  });

  const loginMutation = useMutation({
    mutationFn: async (input: { email: string; password: string }) => {
      const data = await api.post<{ user: PortalUser }>(
        "/api/auth/login",
        input,
      );
      return data.user;
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await api.post("/api/auth/logout");
    },
  });

  const value = useMemo<AuthContextValue>(
    () => ({
      user: meQuery.data ?? null,
      isLoading: meQuery.isLoading,
      login: async (email, password) => {
        const u = await loginMutation.mutateAsync({ email, password });
        qc.setQueryData(["/api/auth/me"], u);
        return u;
      },
      logout: async () => {
        await logoutMutation.mutateAsync();
        qc.setQueryData(["/api/auth/me"], null);
        qc.clear();
      },
      hasRole: (...roles) => {
        const r = meQuery.data?.role;
        return r ? roles.includes(r) : false;
      },
    }),
    [meQuery.data, meQuery.isLoading, loginMutation, logoutMutation, qc],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
