import {
  LayoutDashboard,
  ListChecks,
  CalendarRange,
  Wallet,
  Star,
  Settings,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PortalShell, type NavItem } from "@/components/PortalShell";
import type { VendorStats } from "@/lib/types";
import { Badge } from "@/components/ui";

const NAV: NavItem[] = [
  {
    to: "/vendor",
    label: "Overview",
    icon: <LayoutDashboard size={18} />,
    end: true,
  },
  { to: "/vendor/listings", label: "Listings", icon: <ListChecks size={18} /> },
  {
    to: "/vendor/bookings",
    label: "Bookings",
    icon: <CalendarRange size={18} />,
  },
  { to: "/vendor/payouts", label: "Payouts", icon: <Wallet size={18} /> },
  { to: "/vendor/reviews", label: "Reviews", icon: <Star size={18} /> },
  { to: "/vendor/settings", label: "Settings", icon: <Settings size={18} /> },
];

export function VendorLayout() {
  const { data } = useQuery({
    queryKey: ["/api/vendors/me/stats"],
    queryFn: () => api.get<VendorStats>("/api/vendors/me/stats"),
  });

  const status = data?.vendor.status;
  const tone =
    status === "approved"
      ? "success"
      : status === "suspended" || status === "rejected"
        ? "danger"
        : status === "review"
          ? "info"
          : "warning";

  return (
    <PortalShell
      brand={{
        title: data?.vendor.businessName ?? "Vendor",
        subtitle: "PickRV Vendor",
      }}
      nav={NAV}
      badge={
        status ? (
          <Badge tone={tone}>{status.toUpperCase()}</Badge>
        ) : null
      }
    />
  );
}
