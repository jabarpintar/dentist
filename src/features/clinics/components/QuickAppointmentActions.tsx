"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { updateAppointmentStatusAction } from "@/features/appointments/actions/appointment-actions";
import type { AppointmentStatus } from "@/types/database.types";

interface QuickAppointmentActionsProps {
  appointmentId: string;
  currentStatus: AppointmentStatus;
  whatsappUrl?: string | null;
}

export function QuickAppointmentActions({
  appointmentId,
  currentStatus,
  whatsappUrl,
}: QuickAppointmentActionsProps) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function triggerStatus(nextStatus: AppointmentStatus) {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await updateAppointmentStatusAction({
        id: appointmentId,
        status: nextStatus,
      });
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap items-center gap-1.5">
        {currentStatus === "pending" ? (
          <Button
            type="button"
            size="sm"
            variant="default"
            disabled={isPending}
            onClick={() => triggerStatus("confirmed")}
          >
            {isPending ? "Memproses..." : "Konfirmasi"}
          </Button>
        ) : null}

        {currentStatus === "confirmed" ? (
          <Button
            type="button"
            size="sm"
            variant="default"
            disabled={isPending}
            onClick={() => triggerStatus("checked_in")}
          >
            {isPending ? "Memproses..." : "Check-in"}
          </Button>
        ) : null}

        {currentStatus === "checked_in" ? (
          <Button
            type="button"
            size="sm"
            variant="default"
            disabled={isPending}
            onClick={() => triggerStatus("completed")}
          >
            {isPending ? "Memproses..." : "Selesai"}
          </Button>
        ) : null}

        {whatsappUrl && (currentStatus === "pending" || currentStatus === "confirmed") ? (
          <Button asChild size="sm" variant="outline">
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
              Pengingat WA
            </a>
          </Button>
        ) : null}
      </div>

      {errorMessage ? <p className="text-xs text-destructive">{errorMessage}</p> : null}
    </div>
  );
}
