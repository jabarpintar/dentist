"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Calendar, Stethoscope, UserRound } from "lucide-react";

interface BookingBarService {
  id: string;
  name: string;
  duration_minutes: number;
}

interface BookingBarDoctor {
  id: string;
  full_name: string;
}

interface BookingBarDoctorService {
  doctor_id: string;
  service_id: string;
}

interface HeroInlineBookingBarProps {
  clinicSlug: string;
  services: BookingBarService[];
  doctors: BookingBarDoctor[];
  doctorServices?: readonly BookingBarDoctorService[];
}

export function HeroInlineBookingBar({
  clinicSlug,
  services,
  doctors,
  doctorServices = [],
}: HeroInlineBookingBarProps) {
  const router = useRouter();
  const [selectedServiceId, setSelectedServiceId] = React.useState(services[0]?.id ?? "");
  const [selectedDoctorId, setSelectedDoctorId] = React.useState("");

  const availableDoctors = React.useMemo(() => {
    if (!selectedServiceId || doctorServices.length === 0) {
      return doctors;
    }
    const allowedIds = new Set(
      doctorServices
        .filter((pair) => pair.service_id === selectedServiceId)
        .map((pair) => pair.doctor_id)
    );
    if (allowedIds.size === 0) {
      return doctors;
    }
    return doctors.filter((doctor) => allowedIds.has(doctor.id));
  }, [doctors, doctorServices, selectedServiceId]);

  function handleServiceChange(nextServiceId: string) {
    setSelectedServiceId(nextServiceId);
    if (!selectedDoctorId || doctorServices.length === 0) return;

    const allowedIds = new Set(
      doctorServices
        .filter((pair) => pair.service_id === nextServiceId)
        .map((pair) => pair.doctor_id)
    );
    if (allowedIds.size > 0 && !allowedIds.has(selectedDoctorId)) {
      setSelectedDoctorId("");
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (selectedServiceId) {
      params.set("service", selectedServiceId);
    }
    if (selectedDoctorId) {
      params.set("doctor", selectedDoctorId);
    }
    const query = params.toString();
    router.push(query ? `/${clinicSlug}/book?${query}` : `/${clinicSlug}/book`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      aria-label="Pencarian jadwal real-time Rehani Dental Boutique"
      className="rounded-3xl border border-[#DFD5C5] bg-white p-2.5 shadow-[0_12px_40px_-16px_rgba(28,27,25,0.16)] sm:rounded-full sm:p-2"
    >
      <div className="grid gap-2 sm:grid-cols-12 sm:items-center sm:gap-0">
        <div className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2 sm:col-span-5 sm:rounded-none sm:border-r sm:border-[#ECE4D8] sm:py-1.5">
          <Stethoscope className="h-4 w-4 shrink-0 text-[#9B7532]" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <label
              htmlFor="hero-booking-service"
              className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8B8378]"
            >
              Layanan
            </label>
            <select
              id="hero-booking-service"
              value={selectedServiceId}
              onChange={(event) => handleServiceChange(event.target.value)}
              className="w-full truncate bg-transparent text-sm font-medium text-[#1C1B19] focus:outline-none"
            >
              {services.length === 0 ? (
                <option value="">Pilih di halaman booking</option>
              ) : (
                services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name} ({service.duration_minutes} mnt)
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2 sm:col-span-4 sm:rounded-none sm:py-1.5">
          <UserRound className="h-4 w-4 shrink-0 text-[#9B7532]" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <label
              htmlFor="hero-booking-doctor"
              className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-[#8B8378]"
            >
              Dokter Pilihan
            </label>
            <select
              id="hero-booking-doctor"
              value={selectedDoctorId}
              onChange={(event) => setSelectedDoctorId(event.target.value)}
              className="w-full truncate bg-transparent text-sm font-medium text-[#1C1B19] focus:outline-none"
            >
              <option value="">
                Semua Dokter Tersedia
                {availableDoctors.length > 0 ? ` (${availableDoctors.length})` : ""}
              </option>
              {availableDoctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  {doctor.full_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="sm:col-span-3 sm:pl-2">
          <button
            type="submit"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#1C1B19] px-5 text-sm font-medium text-[#FAF7F2] transition-all hover:bg-[#2F2D29] active:scale-[0.98] sm:rounded-full"
          >
            <Calendar className="h-4 w-4 text-[#DFC180] sm:hidden" aria-hidden="true" />
            <span>Cek Slot</span>
            <ArrowRight className="h-4 w-4 text-[#DFC180]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </form>
  );
}
