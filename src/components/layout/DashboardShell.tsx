import type * as React from "react";
import { LogOut } from "lucide-react";
import { ClinicSwitcher } from "@/components/layout/ClinicSwitcher";
import { DashboardNav } from "@/components/layout/DashboardNav";
import { MobileDashboardChrome } from "@/components/layout/MobileDashboardChrome";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/features/auth/actions/auth-actions";
import type { ActiveClinicContext, UserClinicMembership } from "@/lib/auth/session";
import { CLINIC_ROLE_LABELS } from "@/lib/constants/clinic";

interface DashboardShellProps {
  context: ActiveClinicContext;
  clinics: UserClinicMembership[];
  children: React.ReactNode;
}

export function DashboardShell({ context, clinics, children }: DashboardShellProps) {
  return (
    <div className="min-h-screen bg-muted/20">
      <MobileDashboardChrome
        clinicId={context.clinicId}
        clinicName={context.clinicName}
        clinicSlug={context.clinicSlug}
        role={context.role}
        userEmail={context.user.email ?? ""}
        clinics={clinics}
      />

      <div className="mx-auto flex min-h-screen max-w-7xl flex-col md:flex-row">
        <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-r md:border-border md:bg-background print:hidden">
          <div className="flex-1 overflow-y-auto px-4 py-5">
            <div className="mb-6 space-y-1 px-2">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-base font-semibold tracking-tight text-foreground">
                  {context.clinicName}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{CLINIC_ROLE_LABELS[context.role]}</Badge>
                <span className="truncate text-xs text-muted-foreground">/{context.clinicSlug}</span>
              </div>
              <ClinicSwitcher
                activeClinicId={context.clinicId}
                clinics={clinics}
                canCreateBranch={context.role === "clinic_admin"}
              />
            </div>

            <DashboardNav role={context.role} clinicSlug={context.clinicSlug} />
          </div>

          <div className="border-t border-border p-4">
            <p className="mb-2 truncate px-1 text-xs text-muted-foreground">
              {context.user.email}
            </p>
            <form action={signOutAction}>
              <Button type="submit" variant="outline" size="sm" className="w-full justify-start">
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Keluar</span>
              </Button>
            </form>
          </div>
        </aside>

        <main className="flex-1 px-4 pb-24 pt-5 sm:px-6 md:px-8 md:py-8">
          <div className="mx-auto flex max-w-5xl flex-col gap-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
