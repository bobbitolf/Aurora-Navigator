import {
  LayoutDashboard,
  Users,
  Building2,
  Package,
  CalendarRange,
  ShieldCheck,
  ScrollText,
  Plug,
  Truck,
  ShoppingBag,
} from "lucide-react";
import { PortalShell, type NavItem } from "@/components/PortalShell";
import { Badge } from "@/components/ui";
import { useAuth } from "@/lib/auth";

const NAV: NavItem[] = [
  {
    to: "/admin",
    label: "Overview",
    icon: <LayoutDashboard size={18} />,
    end: true,
  },
  { to: "/admin/users", label: "Users", icon: <Users size={18} /> },
  { to: "/admin/vendors", label: "Vendors", icon: <Building2 size={18} /> },
  { to: "/admin/listings", label: "Listings", icon: <Package size={18} /> },
  {
    to: "/admin/bookings",
    label: "Bookings",
    icon: <CalendarRange size={18} />,
  },
  { to: "/admin/suppliers", label: "Suppliers", icon: <Plug size={18} /> },
  { to: "/admin/fleet", label: "Fleet", icon: <Truck size={18} /> },
  {
    to: "/admin/shop",
    label: "Shop",
    icon: <ShoppingBag size={18} />,
  },
  {
    to: "/admin/compliance",
    label: "Compliance",
    icon: <ShieldCheck size={18} />,
  },
  {
    to: "/admin/audit-log",
    label: "Audit Log",
    icon: <ScrollText size={18} />,
  },
];

export function AdminLayout() {
  const { user } = useAuth();
  return (
    <PortalShell
      brand={{ title: "PickRV Admin", subtitle: "Marketplace Console" }}
      nav={NAV}
      badge={
        <Badge tone={user?.role === "superadmin" ? "purple" : "info"}>
          {user?.role?.toUpperCase()}
        </Badge>
      }
    />
  );
}
