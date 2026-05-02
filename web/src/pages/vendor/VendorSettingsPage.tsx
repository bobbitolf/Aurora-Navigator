import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { PageHeader, Spinner, Badge } from "@/components/ui";
import type { Vendor, VendorStats } from "@/lib/types";

interface FormState {
  businessName: string;
  legalName: string;
  description: string;
  websiteUrl: string;
  contactEmail: string;
  contactPhone: string;
  city: string;
  stateCode: string;
  postalCode: string;
  addressLine1: string;
  addressLine2: string;
  logoUrl: string;
  coverImageUrl: string;
}

function init(v?: Vendor | null): FormState {
  return {
    businessName: v?.businessName ?? "",
    legalName: v?.legalName ?? "",
    description: v?.description ?? "",
    websiteUrl: v?.websiteUrl ?? "",
    contactEmail: v?.contactEmail ?? "",
    contactPhone: v?.contactPhone ?? "",
    city: v?.city ?? "",
    stateCode: v?.stateCode ?? "",
    postalCode: v?.postalCode ?? "",
    addressLine1: v?.addressLine1 ?? "",
    addressLine2: v?.addressLine2 ?? "",
    logoUrl: v?.logoUrl ?? "",
    coverImageUrl: v?.coverImageUrl ?? "",
  };
}

export function VendorSettingsPage() {
  const qc = useQueryClient();
  const stats = useQuery({
    queryKey: ["/api/vendors/me/stats"],
    queryFn: () => api.get<VendorStats>("/api/vendors/me/stats"),
  });
  const vendor = useQuery({
    queryKey: ["/api/vendors/me"],
    queryFn: () => api.get<{ vendor: Vendor }>("/api/vendors/me"),
  });

  const [form, setForm] = useState<FormState>(() => init(null));
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (vendor.data?.vendor) setForm(init(vendor.data.vendor));
  }, [vendor.data?.vendor]);

  const save = useMutation({
    mutationFn: async (input: Partial<FormState>) => {
      const res = await api.patch<{ vendor: Vendor }>("/api/vendors/me", input);
      return res.vendor;
    },
    onSuccess: () => {
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      qc.invalidateQueries({ queryKey: ["/api/vendors/me"] });
      qc.invalidateQueries({ queryKey: ["/api/vendors/me/stats"] });
    },
  });

  if (vendor.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  function update<K extends keyof FormState>(k: K, v: FormState[K]) {
    setForm((s) => ({ ...s, [k]: v }));
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const cleaned: Partial<FormState> = {};
    (Object.keys(form) as Array<keyof FormState>).forEach((k) => {
      const v = form[k];
      cleaned[k] = (v ?? "").trim() === "" ? (null as never) : v;
    });
    save.mutate(cleaned);
  }

  return (
    <>
      <PageHeader
        title="Business settings"
        subtitle="Update your public business profile and contact info."
      />

      {stats.data?.kyc ? (
        <div className="glass-card-strong mb-6 flex items-center justify-between gap-4 p-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-frost">
              Stripe Connect
            </div>
            <div className="font-semibold">KYC: {stats.data.kyc.status}</div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone={stats.data.kyc.chargesEnabled ? "success" : "muted"}>
              charges {stats.data.kyc.chargesEnabled ? "ON" : "OFF"}
            </Badge>
            <Badge tone={stats.data.kyc.payoutsEnabled ? "success" : "muted"}>
              payouts {stats.data.kyc.payoutsEnabled ? "ON" : "OFF"}
            </Badge>
            <Badge tone={stats.data.kyc.detailsSubmitted ? "success" : "muted"}>
              details {stats.data.kyc.detailsSubmitted ? "submitted" : "pending"}
            </Badge>
          </div>
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="glass-card-strong space-y-5 p-6">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="label">Business name</label>
            <input
              className="input"
              value={form.businessName}
              onChange={(e) => update("businessName", e.target.value)}
            />
          </div>
          <div>
            <label className="label">Legal name</label>
            <input
              className="input"
              value={form.legalName}
              onChange={(e) => update("legalName", e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="label">Description</label>
          <textarea
            className="input min-h-24"
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            placeholder="Tell customers what makes your fleet stand out."
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="label">Contact email</label>
            <input
              type="email"
              className="input"
              value={form.contactEmail}
              onChange={(e) => update("contactEmail", e.target.value)}
            />
          </div>
          <div>
            <label className="label">Contact phone</label>
            <input
              className="input"
              value={form.contactPhone}
              onChange={(e) => update("contactPhone", e.target.value)}
            />
          </div>
          <div>
            <label className="label">Website URL</label>
            <input
              className="input"
              value={form.websiteUrl}
              onChange={(e) => update("websiteUrl", e.target.value)}
              placeholder="https://"
            />
          </div>
          <div>
            <label className="label">Logo URL</label>
            <input
              className="input"
              value={form.logoUrl}
              onChange={(e) => update("logoUrl", e.target.value)}
              placeholder="https://"
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <label className="label">Address line 1</label>
            <input
              className="input"
              value={form.addressLine1}
              onChange={(e) => update("addressLine1", e.target.value)}
            />
          </div>
          <div>
            <label className="label">Address line 2</label>
            <input
              className="input"
              value={form.addressLine2}
              onChange={(e) => update("addressLine2", e.target.value)}
            />
          </div>
          <div>
            <label className="label">City</label>
            <input
              className="input"
              value={form.city}
              onChange={(e) => update("city", e.target.value)}
            />
          </div>
          <div>
            <label className="label">State (2-letter)</label>
            <input
              className="input"
              maxLength={2}
              value={form.stateCode}
              onChange={(e) =>
                update("stateCode", e.target.value.toUpperCase())
              }
            />
          </div>
          <div>
            <label className="label">Postal code</label>
            <input
              className="input"
              value={form.postalCode}
              onChange={(e) => update("postalCode", e.target.value)}
            />
          </div>
        </div>

        {save.isError ? (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-200">
            {(save.error as Error).message}
          </div>
        ) : null}
        {saved ? (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">
            Saved.
          </div>
        ) : null}

        <div className="flex justify-end">
          <button
            type="submit"
            className="btn-primary"
            disabled={save.isPending}
          >
            {save.isPending ? <Spinner size={16} /> : "Save changes"}
          </button>
        </div>
      </form>
    </>
  );
}
