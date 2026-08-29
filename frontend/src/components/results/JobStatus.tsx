import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

type JobStatusProps = {
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
  profilesScraped: number;
  error?: string | null;
  startTime: string;
};

const statusCopy = {
  PENDING: "Preparing search",
  PROCESSING: "Searching profiles",
  COMPLETED: "Search complete",
  FAILED: "Search failed",
} as const;

export function JobStatus({
  status,
  profilesScraped,
  error,
  startTime,
}: JobStatusProps) {
  const progress =
    status === "COMPLETED"
      ? 100
      : status === "FAILED"
        ? 100
        : Math.min(Math.round((profilesScraped / 18) * 100), 95);

  return (
    <Card
      className="my-8 border-white/10 bg-white/[0.045] shadow-none"
      aria-live="polite"
    >
      <CardHeader>
        <CardTitle className="flex items-center gap-3 text-white">
          <span
            className={`size-2.5 rounded-full ${status === "FAILED" ? "bg-red-400" : status === "COMPLETED" ? "bg-emerald-400" : "bg-amber-300"}`}
            aria-hidden="true"
          />
          {statusCopy[status]}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex justify-between text-sm text-zinc-400">
          <span>{profilesScraped} profiles indexed</span>
          <span>{progress}%</span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full ${status === "FAILED" ? "bg-red-400" : "bg-rose-300"}`}
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="mt-4 text-xs text-zinc-500">
          Started {new Date(startTime).toLocaleString()}
        </p>
        {error && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-red-300/20 bg-red-300/10 p-3 text-sm text-red-200"
          >
            {error}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
