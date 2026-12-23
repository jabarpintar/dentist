"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, Download, XCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cancelPublicBookingAction } from "@/features/booking/actions/booking-actions";
import {
  buildAppointmentIcs,
  buildGoogleCalendarUrl,
  type CalendarEventInput,
} from "@/lib/utils/calendar";
import type { AppointmentStatus } from "@/types/database.types";

interface BookingConfirmationActionsProps {
  clinicSlug: string;
  appointmentId: string;
  bookingToken: string;
  status: AppointmentStatus;
  calendarEvent: CalendarEventInput;
}

export function BookingConfirmationActions({
  clinicSlug,
  appointmentId,
  bookingToken,
  status,
  calendarEvent,
}: BookingConfirmationActionsProps) {
  const router = useRouter();
  const [confirmingCancel, setConfirmingCancel] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const canCancel = status === "pending" || status === "confirmed";
  const googleCalendarUrl = React.useMemo(
    () => buildGoogleCalendarUrl(calendarEvent),
    [calendarEvent]
  );

  function handleDownloadIcs() {
    const icsContent = buildAppointmentIcs(calendarEvent);
    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `appointment-${appointmentId.slice(0, 8)}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function handleCancelBooking() {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await cancelPublicBookingAction({
        slug: clinicSlug,
        appointment_id: appointmentId,
        booking_token: bookingToken,
      });

      if (!result.ok) {
        setErrorMessage(result.message);
        setConfirmingCancel(false);
        return;
      }

      setConfirmingCancel(false);
      router.refresh();
    });
  }

  return (
    <div className="space-y-3 border-t border-border pt-4">
      {errorMessage ? (
        <Alert variant="destructive">
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {status !== "cancelled" ? (
          <>
            <Button asChild variant="outline" size="sm">
              <a href={googleCalendarUrl} target="_blank" rel="noopener noreferrer">
                <CalendarPlus className="h-4 w-4" />
                <span>Add to Google Calendar</span>
              </a>
            </Button>

            <Button type="button" variant="outline" size="sm" onClick={handleDownloadIcs}>
              <Download className="h-4 w-4" />
              <span>Download .ics</span>
            </Button>
          </>
        ) : null}

        {canCancel && !confirmingCancel ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => setConfirmingCancel(true)}
            disabled={isPending}
          >
            <XCircle className="h-4 w-4" />
            <span>Cancel booking</span>
          </Button>
        ) : null}
      </div>

      {canCancel && confirmingCancel ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-xs">
          <span className="text-foreground">
            Are you sure you want to cancel this appointment? This releases your time slot.
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmingCancel(false)}
              disabled={isPending}
            >
              Keep booking
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleCancelBooking}
              disabled={isPending}
            >
              {isPending ? "Cancelling..." : "Yes, cancel"}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
