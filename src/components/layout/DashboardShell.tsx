import type * as React from "react";
import { LogOut } from "lucide-react";
import { ClinicSwitcher } from "@/components/layout/ClinicSwitcher";
import { DashboardNav } from "@/components/layout/DashboardNav";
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
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col md:flex-row">
        <aside className="w-full border-b border-border bg-background px-4 py-5 md:w-64 md:shrink-0 md:border-r md:border-b-0 print:hidden">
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

          <div className="mt-6 border-t border-border pt-4">
            <p className="mb-2 truncate px-2 text-xs text-muted-foreground">
              {context.user.email}
            </p>
            <form action={signOutAction}>
              <Button type="submit" variant="outline" size="sm" className="w-full justify-start">
                <LogOut className="h-4 w-4" />
                <span>Keluar</span>
              </Button>
            </form>
          </div>
        </aside>

        <main className="flex-1 px-4 py-6 sm:px-6 md:px-8 md:py-8">
          <div className="mx-auto flex max-w-5xl flex-col gap-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
