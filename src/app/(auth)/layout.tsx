import Link from "next/link";

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/30 px-4 py-12">
      <Link
        href="/"
        className="mb-8 text-sm font-semibold uppercase tracking-widest text-primary hover:opacity-80"
      >
        dentist
      </Link>
      {children}
    </div>
  );
}
