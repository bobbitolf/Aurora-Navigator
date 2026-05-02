import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { EmptyState, PageHeader, Spinner } from "@/components/ui";

interface ReviewRow {
  id: string;
  bookingId: string;
  listingId: string;
  customerId: string;
  rating: number;
  title: string | null;
  body: string | null;
  vendorReply: string | null;
  vendorRepliedAt: string | null;
  createdAt: string;
}

export function VendorReviewsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["/api/vendors/me/reviews"],
    queryFn: () => api.get<{ reviews: ReviewRow[] }>("/api/vendors/me/reviews"),
  });

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const reviews = data?.reviews ?? [];

  return (
    <>
      <PageHeader
        title="Reviews"
        subtitle="Customer feedback for your fleet."
      />

      {reviews.length === 0 ? (
        <EmptyState
          title="No reviews yet"
          hint="Reviews appear after customers complete a trip."
        />
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div key={r.id} className="glass-card-strong p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        size={16}
                        className={
                          i < r.rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-frost"
                        }
                      />
                    ))}
                    <span className="ml-2 font-display font-semibold">
                      {r.rating}/5
                    </span>
                  </div>
                  {r.title ? (
                    <div className="mt-2 font-display font-semibold">
                      {r.title}
                    </div>
                  ) : null}
                  {r.body ? (
                    <p className="mt-1 text-sm text-frost">{r.body}</p>
                  ) : null}
                </div>
                <span className="shrink-0 text-xs text-frost">
                  {formatDate(r.createdAt)}
                </span>
              </div>

              {r.vendorReply ? (
                <div className="mt-3 rounded-xl border border-aurora-green/20 bg-aurora-green/5 p-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-aurora-green">
                    Your reply
                  </div>
                  <p className="mt-1 text-sm">{r.vendorReply}</p>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
