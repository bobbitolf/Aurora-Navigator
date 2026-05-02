import { createContext, useContext, useMemo, ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/query-client";
import type { ActivityItem, BookingStatus } from "@/lib/types";
import { useAuth } from "@/contexts/AuthContext";

/**
 * Marketplace booking served by the backend (/api/bookings/*).
 * Money fields are integer cents.
 */
export interface ApiBooking {
  id: string;
  customerId: string;
  vendorId: string;
  listingId: string;
  status: BookingStatus;
  startDate: string;
  endDate: string;
  pickupLocation: string | null;
  dropoffLocation: string | null;
  pricePerDay: number;
  daysCount: number;
  subtotal: number;
  cleaningFee: number;
  securityDeposit: number;
  serviceFee: number;
  taxes: number;
  totalPrice: number;
  platformFee: number;
  vendorPayout: number;
  route: string | null;
  notes: string | null;
  confirmationCode: string | null;
  createdAt: string;
  updatedAt: string;
}

interface BookingContextValue {
  activeBooking: ApiBooking | null;
  activities: ActivityItem[];
  isLoading: boolean;
  refreshBookings: () => Promise<void>;
  updateBookingStatus: (status: BookingStatus) => Promise<void>;
}

const BookingContext = createContext<BookingContextValue | null>(null);

const ACTIVE_BOOKING_STATUSES: BookingStatus[] = ["confirmed", "pickup", "on_road", "return"];

export function BookingProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  const bookingsQuery = useQuery<{ bookings: ApiBooking[] } | null>({
    queryKey: ["/api/bookings/mine"],
    enabled: !!user,
  });

  const activeBooking = useMemo<ApiBooking | null>(() => {
    const list = bookingsQuery.data?.bookings ?? [];
    const active = list.find((b) => ACTIVE_BOOKING_STATUSES.includes(b.status));
    return active ?? null;
  }, [bookingsQuery.data]);

  const refreshBookings = async () => {
    await bookingsQuery.refetch();
  };

  const updateBookingStatus = async (status: BookingStatus) => {
    if (!activeBooking) return;
    await apiRequest("PATCH", `/api/bookings/${activeBooking.id}/status`, { status });
    await bookingsQuery.refetch();
  };

  const value = useMemo<BookingContextValue>(
    () => ({
      activeBooking,
      activities: [],
      isLoading: bookingsQuery.isLoading,
      refreshBookings,
      updateBookingStatus,
    }),
    [activeBooking, bookingsQuery.isLoading],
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
