import { createContext, useContext, useState, useEffect, useMemo, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { UserProfile, TravelStyle } from "@/lib/types";
import * as Crypto from "expo-crypto";

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  isOnboardingComplete: boolean;
  isGuest: boolean;
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  continueAsGuest: () => Promise<void>;
  completeOnboarding: (travelStyle: TravelStyle) => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const USERS_KEY = "alaska_rv_users";
const SESSION_KEY = "alaska_rv_session";
const GUEST_KEY = "alaska_rv_guest";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);

  useEffect(() => {
    loadSession();
  }, []);

  async function loadSession() {
    try {
      const sessionId = await AsyncStorage.getItem(SESSION_KEY);
      if (sessionId) {
        const usersRaw = await AsyncStorage.getItem(USERS_KEY);
        const users: UserProfile[] = usersRaw ? JSON.parse(usersRaw) : [];
        const found = users.find((u) => u.id === sessionId);
        if (found) {
          setUser(found);
          setIsGuest(false);
          setIsLoading(false);
          return;
        }
      }
      const guestFlag = await AsyncStorage.getItem(GUEST_KEY);
      if (guestFlag === "true") {
        setIsGuest(true);
      }
    } catch {
    } finally {
      setIsLoading(false);
    }
  }

  async function getUsers(): Promise<UserProfile[]> {
    const raw = await AsyncStorage.getItem(USERS_KEY);
    return raw ? JSON.parse(raw) : [];
  }

  async function saveUsers(users: UserProfile[]) {
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  async function signUp(email: string, password: string, fullName: string) {
    const users = await getUsers();
    if (users.find((u) => u.email === email)) {
      throw new Error("An account with this email already exists");
    }
    const newUser: UserProfile = {
      id: Crypto.randomUUID(),
      email,
      fullName,
      avatarUrl: "",
      onboardingCompleted: false,
      preferredVehicleType: null,
      travelStyle: null,
      notificationsEnabled: true,
      useMetric: false,
    };
    const hashedPassword = email + ":" + password;
    await AsyncStorage.setItem(`pwd_${newUser.id}`, hashedPassword);
    users.push(newUser);
    await saveUsers(users);
    await AsyncStorage.setItem(SESSION_KEY, newUser.id);
    await AsyncStorage.removeItem(GUEST_KEY);
    setIsGuest(false);
    setUser(newUser);
  }

  async function signIn(email: string, password: string) {
    const users = await getUsers();
    const found = users.find((u) => u.email === email);
    if (!found) {
      throw new Error("No account found with this email");
    }
    const storedPwd = await AsyncStorage.getItem(`pwd_${found.id}`);
    if (storedPwd !== email + ":" + password) {
      throw new Error("Incorrect password");
    }
    await AsyncStorage.setItem(SESSION_KEY, found.id);
    await AsyncStorage.removeItem(GUEST_KEY);
    setIsGuest(false);
    setUser(found);
  }

  async function signOut() {
    await AsyncStorage.removeItem(SESSION_KEY);
    await AsyncStorage.removeItem(GUEST_KEY);
    setIsGuest(false);
    setUser(null);
  }

  async function continueAsGuest() {
    await AsyncStorage.setItem(GUEST_KEY, "true");
    setIsGuest(true);
  }

  async function completeOnboarding(travelStyle: TravelStyle) {
    if (!user) return;
    const updated = { ...user, onboardingCompleted: true, travelStyle };
    const users = await getUsers();
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx >= 0) users[idx] = updated;
    await saveUsers(users);
    await AsyncStorage.setItem(SESSION_KEY, user.id);
    setUser(updated);
  }

  async function updateProfile(updates: Partial<UserProfile>) {
    if (!user) return;
    const updated = { ...user, ...updates };
    const users = await getUsers();
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx >= 0) users[idx] = updated;
    await saveUsers(users);
    setUser(updated);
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
