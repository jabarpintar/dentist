export default function PublicClinicLoading() {
  return (
    <div className="space-y-8 animate-pulse" aria-busy="true" aria-label="Memuat halaman klinik">
      <div className="space-y-4 rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="h-6 w-44 rounded-full bg-muted" />
        <div className="h-8 w-64 max-w-full rounded-md bg-muted" />
        <div className="h-4 w-96 max-w-full rounded bg-muted/70" />
        <div className="h-11 w-48 rounded-lg bg-muted" />
      </div>

      <div className="space-y-4">
        <div className="h-6 w-44 rounded bg-muted" />
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-3 rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="h-5 w-40 rounded bg-muted" />
                <div className="h-5 w-16 rounded-full bg-muted" />
              </div>
              <div className="h-4 w-28 rounded bg-muted/80" />
              <div className="h-10 w-36 rounded-lg bg-muted/70" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
