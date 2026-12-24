import type * as React from "react";
import { LogOut } from "lucide-react";
import { DashboardNav } from "@/components/layout/DashboardNav";
import { MobileDashboardChrome } from "@/components/layout/MobileDashboardChrome";
import { RehaniLogo } from "@/components/shared/RehaniLogo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/features/auth/actions/auth-actions";
import type { ActiveClinicContext } from "@/lib/auth/session";
import { CLINIC_ROLE_LABELS } from "@/lib/constants/clinic";

interface DashboardShellProps {
  context: ActiveClinicContext;
  children: React.ReactNode;
}

export function DashboardShell({ context, children }: DashboardShellProps) {
  const isRehani = context.clinicSlug === "rehani-dental-boutique";

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1B19]">
      <MobileDashboardChrome
        clinicName={context.clinicName}
        clinicSlug={context.clinicSlug}
        role={context.role}
        userEmail={context.user.email ?? ""}
      />

      <div className="mx-auto flex min-h-screen max-w-7xl flex-col md:flex-row">
        <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-r md:border-[#E7DFD3] md:bg-white/90 print:hidden">
          <div className="flex-1 overflow-y-auto px-4 py-5">
            <div className="mb-6 space-y-2 px-2">
              {isRehani ? (
                <RehaniLogo variant="dark" compact />
              ) : (
                <p className="truncate font-serif text-lg font-semibold tracking-tight text-[#1C1B19]">
                  {context.clinicName}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="secondary"
                  className="border border-[#DFC180]/60 bg-[#FAF7F2] text-[#7A5B24]"
                >
                  {CLINIC_ROLE_LABELS[context.role]}
                </Badge>
                <span className="truncate text-xs text-[#726B62]">/{context.clinicSlug}</span>
              </div>
            </div>

            <DashboardNav role={context.role} clinicSlug={context.clinicSlug} />
          </div>

          <div className="border-t border-[#E7DFD3] p-4">
            <p className="mb-2 truncate px-1 text-xs text-[#726B62]">{context.user.email}</p>
            <form action={signOutAction}>
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="h-9 w-full justify-start rounded-xl border-[#D7CCBC] bg-[#FAF7F2] text-[#1C1B19] hover:bg-[#EFE7DA]"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>Keluar</span>
              </Button>
            </form>
          </div>
        </aside>

        <main className="flex-1 px-4 pb-24 pt-5 sm:px-6 md:px-8 md:py-8">
          <div className="mx-auto flex max-w-6xl flex-col gap-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
