import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { Badge, DataTable, PageHeader, Spinner } from "@/components/ui";
import type { AuditLogEntry } from "@/lib/types";

export function AdminAuditLogPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["/api/admin/audit-log"],
    queryFn: () =>
      api.get<{ events: AuditLogEntry[] }>("/api/admin/audit-log"),
  });

  return (
    <>
      <PageHeader
        title="Audit log"
        subtitle="Privileged actions taken by admins and superadmins."
      />

      {isLoading ? (
        <div className="flex h-32 items-center justify-center">
          <Spinner />
        </div>
      ) : (
        <DataTable
          rows={data?.events ?? []}
          rowKey={(r) => r.id}
          emptyText="Audit log is empty."
          columns={[
            {
              header: "When",
              cell: (e) => formatDateTime(e.createdAt),
              className: "whitespace-nowrap text-xs text-frost",
            },
            {
              header: "Actor",
              cell: (e) => (
                <div className="text-xs">
                  <Badge tone={e.actorRole === "superadmin" ? "purple" : "info"}>
                    {e.actorRole ?? "—"}
                  </Badge>
                  <div className="mt-1 font-mono text-frost">
                    {e.actorUserId?.slice(0, 8) ?? "—"}
                  </div>
                </div>
              ),
            },
            {
              header: "Action",
              cell: (e) => (
                <span className="font-mono text-xs">{e.action}</span>
              ),
            },
            {
              header: "Target",
              cell: (e) => (
                <span className="text-xs text-frost">
                  {e.entityType ?? "—"}
                  {e.entityId ? ` · ${e.entityId.slice(0, 12)}` : ""}
                </span>
              ),
            },
            {
              header: "Metadata",
              cell: (e) => (
                <pre className="line-clamp-2 max-w-md whitespace-pre-wrap break-all font-mono text-[10px] text-frost">
                  {e.metadata ? JSON.stringify(e.metadata) : "—"}
                </pre>
              ),
            },
            {
              header: "IP",
              cell: (e) => (
                <span className="font-mono text-xs text-frost">
                  {e.ipAddress ?? "—"}
                </span>
              ),
            },
          ]}
        />
      )}
    </>
  );
}
