import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { formatCents, formatNumber } from "@/lib/format";
import {
  Badge,
  PageHeader,
  Spinner,
  StatCard,
} from "@/components/ui";
import { VendorOnboardingChecklist } from "@/components/VendorOnboardingChecklist";
import type { VendorStats, Booking } from "@/lib/types";
import { ArrowRight, ShieldCheck, ShieldAlert } from "lucide-react";

export function VendorHomePage() {
  const stats = useQuery({
    queryKey: ["/api/vendors/me/stats"],
    queryFn: () => api.get<VendorStats>("/api/vendors/me/stats"),
  });
  const bookings = useQuery({
    queryKey: ["/api/vendors/me/bookings", { limit: 5 }],
    queryFn: () =>
      api.get<{ bookings: Booking[] }>(
        "/api/vendors/me/bookings?limit=5",
      ),
  });

  if (stats.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const s = stats.data;

  return (
    <>
      <PageHeader
        title="Overview"
        subtitle="Your fleet, bookings, and payouts at a glance."
      />

      <VendorOnboardingChecklist />

      {s?.kyc && s.kyc.status !== "verified" ? (
        <div className="glass-card-strong mb-6 flex items-start gap-3 border-amber-500/30 p-4">
          <ShieldAlert className="mt-0.5 text-amber-400" size={20} />
          <div className="flex-1">
            <div className="font-semibold text-snow">
              Finish Stripe Connect onboarding
            </div>
            <p className="mt-1 text-sm text-frost">
              KYC status: <b>{s.kyc.status}</b>. You won't receive payouts until
              identity verification is complete.
            </p>
          </div>
        </div>
      ) : null}
      {s?.kyc && s.kyc.status === "verified" ? (
        <div className="glass-card-strong mb-6 flex items-center gap-3 border-emerald-500/30 p-4">
          <ShieldCheck className="text-emerald-400" size={20} />
          <div className="text-sm text-snow">
            Stripe Connect verified — payouts enabled.
          </div>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active listings"
          value={formatNumber(s?.listings.active)}
          hint={`${formatNumber(s?.listings.total)} total · ${formatNumber(s?.listings.draft)} drafts`}
          accent="green"
        />
        <StatCard
          label="Upcoming bookings"
          value={formatNumber(s?.bookings.upcoming)}
          hint={`${formatNumber(s?.bookings.inFlight)} in flight`}
          accent="blue"
        />
        <StatCard
          label="Gross revenue"
          value={formatCents(s?.bookings.grossCents)}
          hint={`${formatNumber(s?.bookings.completed)} completed bookings`}
          accent="purple"
        />
        <StatCard
          label="Payouts pending"
          value={formatCents(s?.payouts.pendingCents)}
          hint={`${formatCents(s?.payouts.paidCents)} paid all-time`}
          accent="amber"
        />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">
              Recent bookings
            </h2>
            <Link
              to="/vendor/bookings"
              className="text-xs font-semibold text-aurora-green hover:underline"
            >
              View all <ArrowRight size={12} className="inline" />
            </Link>
          </div>
          {bookings.isLoading ? (
            <div className="flex h-32 items-center justify-center">
              <Spinner />
            </div>
          ) : (bookings.data?.bookings ?? []).length === 0 ? (
            <div className="glass-card-strong p-8 text-center text-sm text-frost">
              No bookings yet. New reservations will appear here.
            </div>
          ) : (
            <div className="glass-card-strong divide-y divide-white/5">
              {bookings.data!.bookings.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between p-4"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">
                      {b.confirmationCode ?? b.id.slice(0, 8)}
                    </div>
                    <div className="text-xs text-frost">
                      {new Date(b.startDate).toLocaleDateString()} →{" "}
                      {new Date(b.endDate).toLocaleDateString()} ·{" "}
                      {b.daysCount}d
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge
                      tone={
                        b.status === "completed"
                          ? "success"
                          : b.status === "cancelled" || b.status === "refunded"
                            ? "danger"
                            : "info"
                      }
                    >
                      {b.status}
                    </Badge>
                    <span className="font-display text-sm font-bold">
                      {formatCents(b.totalPrice)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="mb-3 font-display text-lg font-semibold">
            Performance
          </h2>
          <div className="glass-card-strong space-y-4 p-5">
            <div>
              <div className="text-xs uppercase tracking-wider text-frost">
                Average rating
              </div>
              <div className="mt-1 font-display text-2xl font-bold text-aurora-green">
                {(s?.rating.avg ?? 0).toFixed(2)}{" "}
                <span className="text-base font-normal text-frost">/ 5</span>
              </div>
              <div className="text-xs text-frost">
                from {formatNumber(s?.rating.count)} reviews
              </div>
            </div>
            <div className="border-t border-white/5 pt-4">
              <div className="text-xs uppercase tracking-wider text-frost">
                Net to vendor
              </div>
              <div className="mt-1 font-display text-2xl font-bold">
                {formatCents(s?.bookings.payoutCents)}
              </div>
              <div className="text-xs text-frost">
                After platform commission
              </div>
            </div>
            <div className="border-t border-white/5 pt-4">
              <div className="text-xs uppercase tracking-wider text-frost">
                Cancellations
              </div>
              <div className="mt-1 font-display text-2xl font-bold text-frost">
                {formatNumber(s?.bookings.cancelled)}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
