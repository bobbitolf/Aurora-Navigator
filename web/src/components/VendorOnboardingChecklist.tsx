import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { Spinner } from "@/components/ui";
import type { Vendor, VendorStats } from "@/lib/types";
import { Check, Circle, ArrowRight, Clock } from "lucide-react";

interface ChecklistStep {
  key: string;
  title: string;
  description: string;
  done: boolean;
  pending?: boolean;
  href?: string;
  cta?: string;
}

export function VendorOnboardingChecklist() {
  const stats = useQuery({
    queryKey: ["/api/vendors/me/stats"],
    queryFn: () => api.get<VendorStats>("/api/vendors/me/stats"),
  });
  const vendor = useQuery({
    queryKey: ["/api/vendors/me"],
    queryFn: () => api.get<{ vendor: Vendor }>("/api/vendors/me"),
  });

  if (stats.isLoading || vendor.isLoading) {
    return (
      <div className="glass-card-strong mb-6 flex h-32 items-center justify-center p-4">
        <Spinner />
      </div>
    );
  }

  const v = vendor.data?.vendor;
  const s = stats.data;
  if (!v || !s) return null;

  const profileComplete = !!(
    v.businessName &&
    v.contactEmail &&
    v.city &&
    v.stateCode &&
    v.description
  );
  const kycVerified = s.kyc?.status === "verified";
  const hasListing = (s.listings?.total ?? 0) > 0;
  const isApproved = v.status === "approved";

  const steps: ChecklistStep[] = [
    {
      key: "profile",
      title: "Complete your business profile",
      description:
        "Add your business address, contact info, and a short description so customers know who they're booking with.",
      done: profileComplete,
      href: "/vendor/settings",
      cta: profileComplete ? "Edit profile" : "Complete profile",
    },
    {
      key: "kyc",
      title: "Connect Stripe for payouts",
      description:
        "Verify your identity with Stripe Connect (required by IRS) so we can pay you out for bookings.",
      done: kycVerified,
      href: "/vendor/payouts",
      cta: kycVerified ? "View payouts" : "Start KYC",
    },
    {
      key: "listing",
      title: "Create your first listing",
      description:
        "Add photos, pricing, and availability. Drafts won't go live until your account is approved.",
      done: hasListing,
      href: "/vendor/listings",
      cta: hasListing ? "Manage listings" : "Add listing",
    },
    {
      key: "approval",
      title: "Wait for admin approval",
      description: isApproved
        ? "You're approved! Your active listings are visible to customers."
        : v.status === "review"
          ? "Your account is in review. Approval typically takes 1–2 business days."
          : "Once your profile, KYC, and first listing are ready, our team will review and approve your account.",
      done: isApproved,
      pending: !isApproved && (profileComplete || hasListing),
    },
  ];

  const completedCount = steps.filter((s) => s.done).length;
  const allDone = completedCount === steps.length;

  if (allDone) return null;

  const progressPct = Math.round((completedCount / steps.length) * 100);

  return (
    <div className="glass-card-strong mb-6 p-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-aurora-green">
            Welcome to PickRV
          </div>
          <h2 className="mt-1 font-display text-lg font-semibold">
            Let&apos;s get you ready to earn
          </h2>
        </div>
        <div className="text-right">
          <div className="font-display text-2xl font-bold text-aurora-green">
            {completedCount}/{steps.length}
          </div>
          <div className="text-xs text-frost">complete</div>
        </div>
      </div>

      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full bg-gradient-to-r from-aurora-green to-aurora-blue transition-all"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <ul className="mt-5 space-y-3">
        {steps.map((step) => (
          <li
            key={step.key}
            className="flex items-start gap-3 rounded-xl border border-white/5 bg-white/5 p-3"
          >
            <div className="mt-0.5 flex-shrink-0">
              {step.done ? (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-aurora-green text-midnight">
                  <Check size={16} strokeWidth={3} />
                </div>
              ) : step.pending ? (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
                  <Clock size={14} />
                </div>
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white/5 text-frost">
                  <Circle size={14} />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div
                className={`text-sm font-semibold ${step.done ? "text-frost line-through" : "text-snow"}`}
              >
                {step.title}
              </div>
              <p className="mt-0.5 text-xs text-frost">{step.description}</p>
            </div>
            {step.href && step.cta && !step.done ? (
              <Link
                to={step.href}
                className="flex flex-shrink-0 items-center gap-1 self-center rounded-lg bg-aurora-green/15 px-3 py-1.5 text-xs font-semibold text-aurora-green hover:bg-aurora-green/25"
              >
                {step.cta}
                <ArrowRight size={12} />
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
