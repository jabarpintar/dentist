"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, CalendarPlus, Download, XCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  cancelPublicBookingAction,
  getAvailableSlotsAction,
  getNextAvailableDatesAction,
  reschedulePublicBookingAction,
  type AvailableSlot,
  type NextAvailableDate,
} from "@/features/booking/actions/booking-actions";
import {
  buildAppointmentIcs,
  buildGoogleCalendarUrl,
  type CalendarEventInput,
} from "@/lib/utils/calendar";
import { formatTimeInTimezone } from "@/lib/utils/date";
import type { AppointmentStatus } from "@/types/database.types";

interface BookingConfirmationActionsProps {
  clinicSlug: string;
  clinicTimezone: string;
  appointmentId: string;
  bookingToken: string;
  status: AppointmentStatus;
  calendarEvent: CalendarEventInput;
  rescheduleConfig?: {
    doctorId: string;
    serviceId: string;
    minDate: string;
    maxDate: string;
  } | null;
}

export function BookingConfirmationActions({
  clinicSlug,
  clinicTimezone,
  appointmentId,
  bookingToken,
  status,
  calendarEvent,
  rescheduleConfig,
}: BookingConfirmationActionsProps) {
  const router = useRouter();
  const [confirmingCancel, setConfirmingCancel] = React.useState(false);
  const [showReschedule, setShowReschedule] = React.useState(false);
  const [selectedDate, setSelectedDate] = React.useState(rescheduleConfig?.minDate ?? "");
  const [nextDates, setNextDates] = React.useState<NextAvailableDate[]>([]);
  const [slots, setSlots] = React.useState<AvailableSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = React.useState(false);
  const [selectedSlot, setSelectedSlot] = React.useState("");
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const canModify = status === "pending" || status === "confirmed";
  const googleCalendarUrl = React.useMemo(
    () => buildGoogleCalendarUrl(calendarEvent),
    [calendarEvent]
  );

  React.useEffect(() => {
    if (!showReschedule || !rescheduleConfig) {
      return;
    }

    let cancelled = false;
    void getNextAvailableDatesAction({
      slug: clinicSlug,
      doctor_id: rescheduleConfig.doctorId,
      service_id: rescheduleConfig.serviceId,
      from_date: rescheduleConfig.minDate,
    }).then((result) => {
      if (cancelled || !result.ok) {
        return;
      }
      setNextDates(result.data);
      const firstOpen = result.data[0]?.available_date;
      if (firstOpen) {
        setSelectedDate((current) =>
          result.data.some((item) => item.available_date === current) ? current : firstOpen
        );
      }
    });

    return () => {
      cancelled = true;
    };
  }, [showReschedule, clinicSlug, rescheduleConfig]);

  React.useEffect(() => {
    if (!showReschedule || !rescheduleConfig || !selectedDate) {
      return;
    }

    let cancelled = false;
    setSlotsLoading(true);
    setSelectedSlot("");

    void getAvailableSlotsAction({
      slug: clinicSlug,
      doctor_id: rescheduleConfig.doctorId,
      service_id: rescheduleConfig.serviceId,
      date: selectedDate,
    }).then((result) => {
      if (cancelled) {
        return;
      }
      setSlotsLoading(false);
      setSlots(result.ok ? result.data : []);
    });

    return () => {
      cancelled = true;
    };
  }, [showReschedule, clinicSlug, rescheduleConfig, selectedDate]);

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
    setStatusMessage(null);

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
      setStatusMessage("Janji temu Anda berhasil dibatalkan.");
      router.refresh();
    });
  }

  function handleConfirmReschedule() {
    if (!selectedSlot) {
      return;
    }
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await reschedulePublicBookingAction({
        slug: clinicSlug,
        appointment_id: appointmentId,
        booking_token: bookingToken,
        new_starts_at: selectedSlot,
      });

      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      setShowReschedule(false);
      setSelectedSlot("");
      setStatusMessage("Jadwal janji temu Anda berhasil diperbarui.");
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

      {statusMessage ? (
        <Alert>
          <AlertDescription>{statusMessage}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {status !== "cancelled" ? (
          <>
            <Button asChild variant="outline" size="sm">
              <a href={googleCalendarUrl} target="_blank" rel="noopener noreferrer">
                <CalendarPlus className="h-4 w-4" />
                <span>Simpan ke Google Calendar</span>
              </a>
            </Button>

            <Button type="button" variant="outline" size="sm" onClick={handleDownloadIcs}>
              <Download className="h-4 w-4" />
              <span>Unduh .ics</span>
            </Button>
          </>
        ) : null}

        {canModify && rescheduleConfig ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setConfirmingCancel(false);
              setShowReschedule((prev) => !prev);
            }}
            disabled={isPending}
          >
            <CalendarClock className="h-4 w-4" />
            <span>{showReschedule ? "Tutup Ubah Jadwal" : "Ubah Jadwal"}</span>
          </Button>
        ) : null}

        {canModify && !confirmingCancel ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => {
              setShowReschedule(false);
              setConfirmingCancel(true);
            }}
            disabled={isPending}
          >
            <XCircle className="h-4 w-4" />
            <span>Batalkan Janji Temu</span>
          </Button>
        ) : null}
      </div>

      {canModify && showReschedule && rescheduleConfig ? (
        <div className="space-y-3 rounded-md border border-border bg-muted/30 p-4 text-xs">
          <p className="font-medium text-foreground">
            Pilih tanggal dan jam baru ({clinicTimezone})
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="date"
              min={rescheduleConfig.minDate}
              max={rescheduleConfig.maxDate}
              className="h-9 w-40"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
            />
            {nextDates.map((item) => (
              <Button
                key={item.available_date}
                type="button"
                size="sm"
                variant={selectedDate === item.available_date ? "default" : "outline"}
                className="h-7 px-2 text-xs"
                onClick={() => setSelectedDate(item.available_date)}
              >
                {item.available_date} ({item.slot_count})
              </Button>
            ))}
          </div>

          {slotsLoading ? (
            <p className="text-muted-foreground">Memuat slot yang tersedia...</p>
          ) : slots.length === 0 ? (
            <p className="text-muted-foreground">Tidak ada slot kosong di tanggal ini.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {slots.map((slot) => (
                <Button
                  key={slot.starts_at}
                  type="button"
                  size="sm"
                  variant={selectedSlot === slot.starts_at ? "default" : "outline"}
                  className="font-mono text-xs"
                  onClick={() => setSelectedSlot(slot.starts_at)}
                >
                  {formatTimeInTimezone(slot.starts_at, clinicTimezone)}
                </Button>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowReschedule(false)}
              disabled={isPending}
            >
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleConfirmReschedule}
              disabled={isPending || !selectedSlot}
            >
              {isPending ? "Menyimpan..." : "Simpan Jadwal Baru"}
            </Button>
          </div>
        </div>
      ) : null}

      {canModify && confirmingCancel ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-xs">
          <span className="text-foreground">
            Yakin ingin membatalkan janji temu ini? Slot waktu Anda akan dibuka kembali untuk pasien
            lain.
          </span>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmingCancel(false)}
              disabled={isPending}
            >
              Tetap Jadwalkan
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleCancelBooking}
              disabled={isPending}
            >
              {isPending ? "Membatalkan..." : "Ya, Batalkan"}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
