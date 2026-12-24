"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Building2, Plus } from "lucide-react";
import { switchActiveClinicAction } from "@/features/clinics/actions/clinic-actions";
import type { UserClinicMembership } from "@/lib/auth/session";
import { CLINIC_ROLE_LABELS } from "@/lib/constants/clinic";

interface ClinicSwitcherProps {
  activeClinicId: string;
  clinics: UserClinicMembership[];
  canCreateBranch: boolean;
}

export function ClinicSwitcher({
  activeClinicId,
  clinics,
  canCreateBranch,
}: ClinicSwitcherProps) {
  const router = useRouter();
  const [isSwitching, setIsSwitching] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  async function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const nextClinicId = event.target.value;
    if (!nextClinicId || nextClinicId === activeClinicId) {
      return;
    }

    setErrorMessage(null);
    setIsSwitching(true);

    try {
      const result = await switchActiveClinicAction(nextClinicId);
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }
      router.refresh();
    } finally {
      setIsSwitching(false);
    }
  }

  if (clinics.length <= 1 && !canCreateBranch) {
    return null;
  }

  return (
    <div className="mt-3 space-y-2">
      {clinics.length > 1 ? (
        <div className="space-y-1">
          <label
            htmlFor="clinic-branch-switcher"
            className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground"
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Pindah Cabang ({clinics.length})</span>
          </label>
          <select
            id="clinic-branch-switcher"
            value={activeClinicId}
            onChange={handleChange}
            disabled={isSwitching}
            className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
          >
            {clinics.map((clinic) => (
              <option key={clinic.clinicId} value={clinic.clinicId}>
                {clinic.clinicName} ({CLINIC_ROLE_LABELS[clinic.role]})
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {canCreateBranch ? (
        <Link
          href="/onboarding?new=1"
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Tambah cabang baru</span>
        </Link>
      ) : null}

      {errorMessage ? <p className="text-xs text-destructive">{errorMessage}</p> : null}
    </div>
  );
}
