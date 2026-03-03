import { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Booking, ActivityItem, BookingStatus } from "@/lib/types";
import { createDemoBooking, createDemoActivity } from "@/lib/data";
import { useAuth } from "@/contexts/AuthContext";

interface BookingContextValue {
  activeBooking: Booking | null;
  activities: ActivityItem[];
  isLoading: boolean;
  updateBookingStatus: (status: BookingStatus) => Promise<void>;
  refreshBookings: () => Promise<void>;
}

const BookingContext = createContext<BookingContextValue | null>(null);

function bookingKey(userId: string) {
  return `alaska_rv_booking:${userId}`;
}

function activityKey(userId: string) {
  return `alaska_rv_activity:${userId}`;
}

export function BookingProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [activeBooking, setActiveBooking] = useState<Booking | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const userIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    userIdRef.current = user?.id;
    if (user) {
      loadBookingData(user.id);
    } else {
      setActiveBooking(null);
      setActivities([]);
      setIsLoading(false);
    }
  }, [user?.id]);

  async function loadBookingData(userId: string) {
    setIsLoading(true);
    try {
      const bKey = bookingKey(userId);
      const aKey = activityKey(userId);
      const [bookingRaw, activityRaw] = await Promise.all([
        AsyncStorage.getItem(bKey),
        AsyncStorage.getItem(aKey),
      ]);

      if (bookingRaw) {
        setActiveBooking(JSON.parse(bookingRaw));
      } else {
        const demo = createDemoBooking(userId);
        await AsyncStorage.setItem(bKey, JSON.stringify(demo));
        setActiveBooking(demo);
      }

      if (activityRaw) {
        setActivities(JSON.parse(activityRaw));
      } else {
        const demoAct = createDemoActivity();
        await AsyncStorage.setItem(aKey, JSON.stringify(demoAct));
        setActivities(demoAct);
      }
    } catch {
    } finally {
      setIsLoading(false);
    }
  }

  const updateBookingStatus = useCallback(async (status: BookingStatus) => {
    const userId = userIdRef.current;
    if (!userId) return;

    setActiveBooking((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, status };
      AsyncStorage.setItem(bookingKey(userId), JSON.stringify(updated));
      return updated;
    });

    const statusLabels: Record<BookingStatus, string> = {
      confirmed: "Booking Confirmed",
      pickup: "Vehicle Pickup",
      on_road: "On the Road",
      return: "Returning Vehicle",
      completed: "Trip Completed",
    };
    const newActivity: ActivityItem = {
      id: Date.now().toString(),
      type: "status_changed",
      title: statusLabels[status],
      description: `Status updated to ${statusLabels[status]}`,
      timestamp: new Date().toISOString(),
      icon: "swap-horizontal-outline",
      color: "#00E89D",
    };

    setActivities((prev) => {
      const updatedActivities = [newActivity, ...prev];
      AsyncStorage.setItem(activityKey(userId), JSON.stringify(updatedActivities));
      return updatedActivities;
    });
  }, []);

  const refreshBookings = useCallback(async () => {
    if (user) {
      await loadBookingData(user.id);
    }
  }, [user?.id]);

  const value = useMemo(
    () => ({
      activeBooking,
      activities,
      isLoading,
      updateBookingStatus,
      refreshBookings,
    }),
    [activeBooking, activities, isLoading, updateBookingStatus, refreshBookings],
  );

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
}

export function useBooking() {
  const context = useContext(BookingContext);
  if (!context) {
    throw new Error("useBooking must be used within a BookingProvider");
  }
  return context;
}
