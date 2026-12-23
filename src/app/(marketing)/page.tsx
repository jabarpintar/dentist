import Link from "next/link";
import {
  BriefcaseMedical,
  Building2,
  CalendarCheck2,
  CalendarClock,
  Globe,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const FEATURES = [
  {
    icon: Building2,
    title: "Isolated Clinic Workspaces",
    description:
      "Each clinic runs in its own tenant-isolated workspace backed by PostgreSQL Row Level Security.",
  },
  {
    icon: Globe,
    title: "Dedicated Public Booking URL",
    description:
      "Share your custom /{slug} page so patients can pick a service, dentist, and open slot without creating an account.",
  },
  {
    icon: CalendarClock,
    title: "Flexible Doctor Schedules",
    description:
      "Configure multiple weekly working blocks per doctor plus date-specific days off or custom holiday hours.",
  },
  {
    icon: CalendarCheck2,
    title: "Double-Booking Prevention",
    description:
      "Real-time slot computation respects clinic timezone, service duration, and database-level overlap locks.",
  },
  {
    icon: BriefcaseMedical,
    title: "Doctors & Dental Services",
    description:
      "Manage active dentist profiles, treatment durations, optional informational pricing, and doctor-service pairings.",
  },
  {
    icon: ShieldCheck,
    title: "Role-Based Clinic Access",
    description:
      "Scoped permissions for Clinic Admins, Doctors, and Receptionists across appointments, patients, and settings.",
  },
] as const;

export default function MarketingHomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-base font-semibold tracking-tight">
            dentist
          </Link>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Staff sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/signup">Create clinic</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6">
        <section className="py-16 sm:py-24">
          <div className="max-w-3xl space-y-6">
            <Badge variant="secondary">Multi-Tenant Dental Booking Platform</Badge>
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
              Online booking and schedule management built for dental clinics.
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
              Launch an isolated workspace for your clinic team to manage doctors, services,
              weekly schedules, and appointments—paired with a clean public booking page at your
              clinic slug.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button asChild size="lg">
                <Link href="/signup">Create Clinic Workspace</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/login">Staff Sign In</Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="border-t border-border py-16">
          <div className="mb-10 max-w-2xl space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight">Everything your clinic needs</h2>
            <p className="text-sm text-muted-foreground">
              Focused on fast scheduling, clear role boundaries, and conflict-free patient bookings.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title}>
                  <CardHeader className="pb-3">
                    <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-base">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-sm leading-relaxed">
                      {feature.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-muted-foreground">
          <span>dentist · Dental Clinic Booking &amp; Scheduling</span>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-foreground">
              Sign in
            </Link>
            <Link href="/signup" className="hover:text-foreground">
              Get started
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
