import Link from "next/link";

export default function ClinicNotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-start justify-center gap-4 px-6">
      <h1 className="text-2xl font-semibold text-foreground">Clinic not found</h1>
      <p className="text-sm text-muted-foreground">
        This booking page does not exist or is currently unavailable.
      </p>
      <Link
        href="/"
        className="inline-flex h-9 items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
      >
        Back to Home
      </Link>
    </main>
  );
}
