export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Memuat halaman dashboard">
      <div className="space-y-2 border-b border-border pb-5">
        <div className="h-7 w-52 rounded-md bg-muted" />
        <div className="h-4 w-80 max-w-full rounded-md bg-muted/70" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="space-y-3 rounded-xl border border-border bg-card p-5">
            <div className="h-3.5 w-24 rounded bg-muted" />
            <div className="h-7 w-28 rounded bg-muted" />
            <div className="h-3 w-36 rounded bg-muted/70" />
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-64 rounded-xl border border-border bg-card p-5">
          <div className="h-4 w-40 rounded bg-muted" />
          <div className="mt-4 space-y-3">
            <div className="h-10 rounded-lg bg-muted/60" />
            <div className="h-10 rounded-lg bg-muted/60" />
            <div className="h-10 rounded-lg bg-muted/60" />
          </div>
        </div>
        <div className="h-64 rounded-xl border border-border bg-card p-5">
          <div className="h-4 w-40 rounded bg-muted" />
          <div className="mt-4 space-y-3">
            <div className="h-10 rounded-lg bg-muted/60" />
            <div className="h-10 rounded-lg bg-muted/60" />
            <div className="h-10 rounded-lg bg-muted/60" />
          </div>
        </div>
      </div>
    </div>
  );
}
