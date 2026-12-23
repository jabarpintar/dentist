import Link from "next/link";

export default function MarketingHomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-16">
      <div className="space-y-6">
        <p className="text-sm font-medium uppercase tracking-widest text-primary">dentist</p>
        <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
          Online booking and schedule management for dental clinics.
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
          Give your clinic an isolated workspace for doctors, services, schedules, and appointments,
          plus a dedicated public booking page at your clinic slug.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            href="/signup"
            className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            Create Clinic Workspace
          </Link>
          <Link
            href="/login"
            className="inline-flex h-10 items-center justify-center rounded-md border border-border px-5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            Staff Sign In
          </Link>
        </div>
      </div>
    </main>
  );
}
