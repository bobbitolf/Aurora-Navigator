import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import {
  Badge,
  DataTable,
  PageHeader,
  Spinner,
} from "@/components/ui";
import { useAuth } from "@/lib/auth";
import type { PortalUser, UserRole } from "@/lib/types";

const roleTone: Record<UserRole, "success" | "purple" | "info" | "muted"> = {
  customer: "muted",
  vendor: "info",
  admin: "purple",
  superadmin: "success",
};

const ROLE_OPTIONS: Array<{ id: "all" | UserRole; label: string }> = [
  { id: "all", label: "All" },
  { id: "customer", label: "Customers" },
  { id: "vendor", label: "Vendors" },
  { id: "admin", label: "Admins" },
  { id: "superadmin", label: "Super admins" },
];

export function AdminUsersPage() {
  const { user: me } = useAuth();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"all" | UserRole>("all");
  const [q, setQ] = useState("");

  const params = new URLSearchParams();
  if (filter !== "all") params.set("role", filter);
  if (q.trim()) params.set("q", q.trim());
  const qs = params.toString();

  const { data, isLoading } = useQuery({
    queryKey: ["/api/admin/users", qs],
    queryFn: () =>
      api.get<{ users: PortalUser[] }>(
        `/api/admin/users${qs ? `?${qs}` : ""}`,
      ),
  });

  const setRole = useMutation({
    mutationFn: async ({ id, role }: { id: string; role: UserRole }) => {
      await api.patch(`/api/admin/users/${id}/role`, { role });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/users"] });
      qc.invalidateQueries({ queryKey: ["/api/admin/stats"] });
    },
  });

  return (
    <>
      <PageHeader title="Users" subtitle="All registered accounts." />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {ROLE_OPTIONS.map((o) => (
          <button
            key={o.id}
            onClick={() => setFilter(o.id)}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
              filter === o.id
                ? "border-aurora-green bg-aurora-green/15 text-aurora-green"
                : "border-white/10 bg-white/5 text-frost hover:bg-white/10"
            }`}
          >
            {o.label}
          </button>
        ))}
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search email or name…"
          className="input ml-auto max-w-xs"
        />
      </div>

      {isLoading ? (
        <div className="flex h-32 items-center justify-center">
          <Spinner />
        </div>
      ) : (
        <DataTable
          rows={data?.users ?? []}
          rowKey={(r) => r.id}
          emptyText="No users match these filters."
          columns={[
            {
              header: "User",
              cell: (u) => (
                <div>
                  <div className="font-semibold">
                    {u.fullName ?? "—"}
                  </div>
                  <div className="text-xs text-frost">{u.email}</div>
                </div>
              ),
            },
            {
              header: "Role",
              cell: (u) => <Badge tone={roleTone[u.role]}>{u.role}</Badge>,
            },
            {
              header: "Onboarded",
              cell: (u) => (
                <Badge tone={u.onboardingCompleted ? "success" : "muted"}>
                  {u.onboardingCompleted ? "yes" : "no"}
                </Badge>
              ),
            },
            {
              header: "Phone",
              cell: (u) => u.phone ?? "—",
              className: "text-xs text-frost",
            },
            {
              header: "Actions",
              cell: (u) => {
                const canEdit =
                  me?.role === "superadmin" && u.id !== me.id;
                if (!canEdit) {
                  return <span className="text-xs text-frost">—</span>;
                }
                return (
                  <select
                    value={u.role}
                    disabled={setRole.isPending}
                    onChange={(e) =>
                      setRole.mutate({
                        id: u.id,
                        role: e.target.value as UserRole,
                      })
                    }
                    className="input !py-1.5 !text-xs"
                  >
                    <option value="customer">customer</option>
                    <option value="vendor">vendor</option>
                    <option value="admin">admin</option>
                    <option value="superadmin">superadmin</option>
                  </select>
                );
              },
            },
          ]}
        />
      )}
    </>
  );
}
