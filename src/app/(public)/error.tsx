"use client";

interface ErrorProps {
  reset: () => void;
}

export default function PublicBookingError({ reset }: ErrorProps) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-start justify-center gap-4 px-6">
      <h2 className="text-xl font-semibold text-foreground">Unable to load booking page</h2>
      <p className="text-sm text-muted-foreground">
        We could not load availability right now. Please try again.
      </p>
      <button
        type="button"
        onClick={reset}
        className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
      >
        Retry
      </button>
    </main>
  );
}
