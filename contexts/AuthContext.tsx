import { createContext, useContext, useState, useEffect, useMemo, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { fetch } from "expo/fetch";
import { apiRequest, getApiUrl, queryClient } from "@/lib/query-client";
import type { TravelStyle } from "@/lib/types";

export type UserRole = "customer" | "vendor" | "admin" | "superadmin";

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  fullName: string | null;
  avatarUrl: string | null;
  phone: string | null;
  onboardingCompleted: boolean;
  travelStyle: TravelStyle | null;
  notificationsEnabled: boolean;
  useMetric: boolean;
  emailVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isOnboardingComplete: boolean;
  isGuest: boolean;
  signUp: (
    email: string,
    password: string,
    fullName: string,
    role?: "customer" | "vendor",
    businessName?: string,
  ) => Promise<AuthUser>;
  signIn: (email: string, password: string) => Promise<AuthUser>;
  signOut: () => Promise<void>;
  continueAsGuest: () => Promise<void>;
  completeOnboarding: (travelStyle: TravelStyle) => Promise<void>;
  updateProfile: (updates: Partial<AuthUser>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const GUEST_KEY = "pickrv_guest";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);

  useEffect(() => {
    loadSession();
  }, []);

  async function loadSession() {
    try {
      const baseUrl = getApiUrl();
      const url = new URL("/api/auth/me", baseUrl);
      const res = await fetch(url.toString(), { credentials: "include" });
      if (res.status === 401) {
        const guestFlag = await AsyncStorage.getItem(GUEST_KEY);
        if (guestFlag === "true") setIsGuest(true);
        return;
      }
      if (!res.ok) {
        return;
      }
      const json = (await res.json()) as { user: AuthUser } | null;
      if (json?.user) {
        setUser(json.user);
        setIsGuest(false);
      } else {
        const guestFlag = await AsyncStorage.getItem(GUEST_KEY);
        if (guestFlag === "true") setIsGuest(true);
      }
    } catch {
      const guestFlag = await AsyncStorage.getItem(GUEST_KEY);
      if (guestFlag === "true") setIsGuest(true);
    } finally {
      setIsLoading(false);
    }
  }

  async function signUp(
    email: string,
    password: string,
    fullName: string,
    role: "customer" | "vendor" = "customer",
    businessName?: string,
  ): Promise<AuthUser> {
    const res = await apiRequest("POST", "/api/auth/register", {
      email,
      password,
      fullName,
      role,
      ...(businessName ? { businessName } : {}),
    });
    const json = (await res.json()) as { user: AuthUser };
    await AsyncStorage.removeItem(GUEST_KEY);
    setIsGuest(false);
    setUser(json.user);
    queryClient.setQueryData(["/api/auth/me"], { user: json.user });
    return json.user;
  }

  async function signIn(email: string, password: string): Promise<AuthUser> {
    const res = await apiRequest("POST", "/api/auth/login", { email, password });
    const json = (await res.json()) as { user: AuthUser };
    await AsyncStorage.removeItem(GUEST_KEY);
    setIsGuest(false);
    setUser(json.user);
    queryClient.setQueryData(["/api/auth/me"], { user: json.user });
    return json.user;
  }

  async function signOut() {
    try {
      await apiRequest("POST", "/api/auth/logout", {});
    } catch {
      // ignore network errors during logout
    }
    await AsyncStorage.removeItem(GUEST_KEY);
    setIsGuest(false);
    setUser(null);
    queryClient.clear();
  }

  async function continueAsGuest() {
    await AsyncStorage.setItem(GUEST_KEY, "true");
    setIsGuest(true);
  }

  async function completeOnboarding(travelStyle: TravelStyle) {
    if (!user) return;
    const res = await apiRequest("PATCH", "/api/auth/me", {
      onboardingCompleted: true,
      travelStyle,
    });
    const json = (await res.json()) as { user: AuthUser };
    setUser(json.user);
    queryClient.setQueryData(["/api/auth/me"], { user: json.user });
  }

  async function updateProfile(updates: Partial<AuthUser>) {
    if (!user) return;
    // Optimistic
    setUser((prev) => (prev ? { ...prev, ...updates } : prev));
    try {
      const res = await apiRequest("PATCH", "/api/auth/me", updates);
      const json = (await res.json()) as { user: AuthUser };
      setUser(json.user);
      queryClient.setQueryData(["/api/auth/me"], { user: json.user });
    } catch (err) {
      // Re-sync on failure
      await loadSession();
      throw err;
    }
  }

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isOnboardingComplete: user?.onboardingCompleted ?? false,
      isGuest,
      signUp,
      signIn,
      signOut,
      continueAsGuest,
      completeOnboarding,
      updateProfile,
    }),
    [user, isLoading, isGuest],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
