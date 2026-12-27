"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, Loader2, Search } from "lucide-react";
import {
  lookupPublicBookingByCodeAction,
  type LookupBookingResult,
} from "@/features/booking/actions/booking-actions";
import { APPOINTMENT_STATUS_LABELS } from "@/lib/constants/clinic";
import { formatDateTimeInTimezone, formatTimeInTimezone } from "@/lib/utils/date";

interface BookingCodeLookupFormProps {
  clinicSlug: string;
}

export function BookingCodeLookupForm({ clinicSlug }: BookingCodeLookupFormProps) {
  const [bookingCode, setBookingCode] = React.useState("");
  const [patientPhone, setPatientPhone] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<LookupBookingResult | null>(null);
  const [isPending, startTransition] = React.useTransition();

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setResult(null);

    startTransition(async () => {
      const response = await lookupPublicBookingByCodeAction({
        slug: clinicSlug,
        booking_code: bookingCode,
        patient_phone: patientPhone,
      });

      if (!response.ok) {
        setError(response.message);
        return;
      }

      setResult(response.data);
    });
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
        <div>
          <label
            htmlFor="lookup-booking-code"
            className="mb-1.5 block text-xs font-bold text-[#211A13]"
          >
            Kode booking
          </label>
          <input
            id="lookup-booking-code"
            type="text"
            value={bookingCode}
            onChange={(event) => setBookingCode(event.target.value.toUpperCase())}
            placeholder="cth. RHB-7A9C2F"
            className="min-h-[48px] w-full rounded-xl border-[1.5px] border-[#CFC0A2] bg-white px-4 font-mono text-sm uppercase tracking-wider text-[#211A13] placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-[#8B8378] focus:border-[#8A6420] focus:outline-none focus:ring-2 focus:ring-[#A87C2F]/35"
          />
        </div>

        <div>
          <label
            htmlFor="lookup-booking-phone"
            className="mb-1.5 block text-xs font-bold text-[#211A13]"
          >
            Nomor WhatsApp saat mendaftar
          </label>
          <input
            id="lookup-booking-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={patientPhone}
            onChange={(event) => setPatientPhone(event.target.value)}
            placeholder="cth. 0812-3456-7890"
            className="min-h-[48px] w-full rounded-xl border-[1.5px] border-[#CFC0A2] bg-white px-4 text-sm text-[#211A13] placeholder:text-[#8B8378] focus:border-[#8A6420] focus:outline-none focus:ring-2 focus:ring-[#A87C2F]/35"
          />
        </div>

        <button
          type="submit"
          disabled={isPending || !bookingCode.trim() || !patientPhone.trim()}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#211A13] px-5 text-sm font-bold text-[#FAF6EE] transition-colors hover:bg-[#8A6420] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Mencari Jadwal…</span>
            </>
          ) : (
            <>
              <Search className="h-4 w-4 text-[#E9C877]" aria-hidden="true" />
              <span>Lihat Jadwal Saya</span>
            </>
          )}
        </button>
      </form>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-2xl border border-[#EFC4C0] bg-[#FAECEA] px-4 py-3 text-xs leading-relaxed text-[#B3372E]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {result ? (
        <div
          role="status"
          className="space-y-3 rounded-2xl border border-[#BFE0CD] bg-[#E7F3EC] p-4 text-sm text-[#211A13]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-serif text-lg font-bold tracking-wider text-[#14532D]">
              {result.booking_code}
            </span>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#14532D]">
              {APPOINTMENT_STATUS_LABELS[result.status]}
            </span>
          </div>
          <div className="space-y-0.5 text-xs leading-relaxed text-[#211A13]">
            <p className="font-semibold">{result.service_name}</p>
            <p>{result.doctor_name}</p>
            <p className="tabular-nums">
              {formatDateTimeInTimezone(result.starts_at, result.clinic_timezone)} –{" "}
              {formatTimeInTimezone(result.ends_at, result.clinic_timezone)} WIB
            </p>
          </div>
          <Link
            href={`/${result.clinic_slug}/booking/${result.appointment_id}?token=${encodeURIComponent(result.booking_token)}`}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#211A13] px-4 text-xs font-semibold text-[#FAF6EE] transition-colors hover:bg-[#8A6420]"
          >
            <span>Kelola / Reschedule Jadwal</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#E9C877]" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </div>
  );
}
