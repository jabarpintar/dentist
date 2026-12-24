"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { GoogleSignInButton } from "@/features/auth/components/GoogleSignInButton";
import {
  createPublicBookingAction,
  getAvailableSlotsAction,
  getNextAvailableDatesAction,
  type AvailableSlot,
  type NextAvailableDate,
} from "@/features/booking/actions/booking-actions";
import {
  createPublicBookingSchema,
  type CreatePublicBookingInput,
  type PublicClinicCatalog,
} from "@/features/booking/schemas/booking-schemas";
import type { PublicClinicProfile } from "@/lib/tenant/resolve-slug";
import {
  addDaysToIsoDate,
  formatCurrencyAmount,
  formatTimeInTimezone,
} from "@/lib/utils/date";
import { cn } from "@/lib/utils/cn";

interface PublicBookingFormProps {
  clinic: PublicClinicProfile;
  catalog: PublicClinicCatalog;
  minDate: string;
  initialServiceId?: string;
  initialDoctorId?: string;
  signedInPatient?: {
    email: string;
    fullName: string;
  } | null;
}

const BOOKING_FIELDS = new Set<keyof CreatePublicBookingInput>([
  "slug",
  "service_id",
  "doctor_id",
  "starts_at",
  "patient_name",
  "patient_phone",
  "patient_email",
  "patient_notes",
]);

export function PublicBookingForm({
  clinic,
  catalog,
  minDate,
  initialServiceId,
  initialDoctorId,
  signedInPatient,
}: PublicBookingFormProps) {
  const router = useRouter();
  const maxDate = React.useMemo(
    () => addDaysToIsoDate(minDate, clinic.max_booking_advance_days),
    [minDate, clinic.max_booking_advance_days]
  );

  const bookableServices = React.useMemo(() => {
    const pairedServiceIds = new Set(catalog.doctor_services.map((pair) => pair.service_id));
    return catalog.services.filter((service) => pairedServiceIds.has(service.id));
  }, [catalog]);

  const defaultServiceId = React.useMemo(() => {
    if (initialServiceId && bookableServices.some((s) => s.id === initialServiceId)) {
      return initialServiceId;
    }
    if (initialDoctorId) {
      const pairing = catalog.doctor_services.find((pair) => pair.doctor_id === initialDoctorId);
      if (pairing) {
        return pairing.service_id;
      }
    }
    return bookableServices[0]?.id ?? "";
  }, [initialServiceId, initialDoctorId, bookableServices, catalog.doctor_services]);

  const getDoctorsForService = React.useCallback(
    (serviceId: string) => {
      const allowedIds = new Set(
        catalog.doctor_services
          .filter((pair) => pair.service_id === serviceId)
          .map((pair) => pair.doctor_id)
      );
      return catalog.doctors.filter((doctor) => allowedIds.has(doctor.id));
    },
    [catalog]
  );

  const initialDoctors = React.useMemo(
    () => getDoctorsForService(defaultServiceId),
    [defaultServiceId, getDoctorsForService]
  );

  const defaultDoctorId =
    initialDoctorId && initialDoctors.some((d) => d.id === initialDoctorId)
      ? initialDoctorId
      : (initialDoctors[0]?.id ?? "");

  const [selectedDate, setSelectedDate] = React.useState<string>(minDate);
  const [nextDates, setNextDates] = React.useState<NextAvailableDate[]>([]);
  const [slots, setSlots] = React.useState<AvailableSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = React.useState(false);
  const [slotsError, setSlotsError] = React.useState<string | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isSubmitting, startSubmitTransition] = React.useTransition();

  const form = useForm<CreatePublicBookingInput>({
    resolver: zodResolver(createPublicBookingSchema),
    defaultValues: {
      slug: clinic.slug,
      service_id: defaultServiceId,
      doctor_id: defaultDoctorId,
      starts_at: "",
      patient_name: signedInPatient?.fullName ?? "",
      patient_phone: "",
      patient_email: signedInPatient?.email ?? "",
      patient_notes: "",
    },
  });

  const watchedServiceId = form.watch("service_id");
  const watchedDoctorId = form.watch("doctor_id");
  const watchedStartsAt = form.watch("starts_at");

  const availableDoctors = React.useMemo(
    () => getDoctorsForService(watchedServiceId),
    [watchedServiceId, getDoctorsForService]
  );

  React.useEffect(() => {
    if (!watchedServiceId) {
      return;
    }
    const stillValid = availableDoctors.some((doctor) => doctor.id === watchedDoctorId);
    if (!stillValid) {
      form.setValue("doctor_id", availableDoctors[0]?.id ?? "");
      form.setValue("starts_at", "");
    }
  }, [watchedServiceId, watchedDoctorId, availableDoctors, form]);

  React.useEffect(() => {
    if (!watchedServiceId || !watchedDoctorId) {
      setNextDates([]);
      return;
    }

    let cancelled = false;
    void getNextAvailableDatesAction({
      slug: clinic.slug,
      service_id: watchedServiceId,
      doctor_id: watchedDoctorId,
      from_date: minDate,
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
  }, [clinic.slug, watchedServiceId, watchedDoctorId, minDate]);

  React.useEffect(() => {
    if (!watchedServiceId || !watchedDoctorId || !selectedDate) {
      setSlots([]);
      return;
    }

    let cancelled = false;
    setSlotsLoading(true);
    setSlotsError(null);
    form.setValue("starts_at", "");

    void getAvailableSlotsAction({
      slug: clinic.slug,
      service_id: watchedServiceId,
      doctor_id: watchedDoctorId,
      date: selectedDate,
    }).then((result) => {
      if (cancelled) {
        return;
      }
      setSlotsLoading(false);
      if (!result.ok) {
        setSlots([]);
        setSlotsError(result.message);
        return;
      }
      setSlots(result.data);
    });

    return () => {
      cancelled = true;
    };
  }, [clinic.slug, watchedServiceId, watchedDoctorId, selectedDate, form]);

  function onSubmit(values: CreatePublicBookingInput) {
    setFormError(null);

    startSubmitTransition(async () => {
      const result = await createPublicBookingAction(values);
      if (!result.ok) {
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            const firstMessage = messages[0];
            if (firstMessage && BOOKING_FIELDS.has(field as keyof CreatePublicBookingInput)) {
              form.setError(field as keyof CreatePublicBookingInput, { message: firstMessage });
            }
          }
        }
        setFormError(result.message);
        return;
      }

      const tokenParam = encodeURIComponent(result.data.booking_token);
      router.push(`/${result.data.clinic_slug}/booking/${result.data.appointment_id}?token=${tokenParam}`);
    });
  }

  if (bookableServices.length === 0) {
    return (
      <Alert>
        <AlertDescription>
          Booking online belum tersedia saat ini karena belum ada layanan yang terhubung dengan
          dokter aktif.
        </AlertDescription>
      </Alert>
    );
  }

  const selectedService = bookableServices.find((service) => service.id === watchedServiceId);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Jadwalkan Kunjungan</CardTitle>
        <CardDescription>
          Pilih layanan, dokter, dan jam yang paling nyaman untuk Anda. Semua waktu ditampilkan
          dalam zona waktu {clinic.timezone}.
        </CardDescription>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <CardContent className="space-y-6">
            {formError ? (
              <Alert variant="destructive">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            ) : null}

            {signedInPatient ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-muted/30 px-4 py-3 text-xs">
                <span className="text-muted-foreground">
                  Masuk sebagai{" "}
                  <strong className="text-foreground">{signedInPatient.email}</strong>. Riwayat
                  janji temu akan otomatis tersimpan di Portal Pasien Anda.
                </span>
                <Button asChild variant="link" size="sm" className="h-auto p-0 text-xs">
                  <Link href="/portal">Buka Portal Pasien</Link>
                </Button>
              </div>
            ) : (
              <div className="flex flex-col justify-between gap-3 rounded-md border border-border bg-muted/20 p-4 sm:flex-row sm:items-center">
                <div className="space-y-0.5 text-xs">
                  <p className="font-medium text-foreground">
                    Ingin riwayat kunjungan tersimpan otomatis? (Opsional)
                  </p>
                  <p className="text-muted-foreground">
                    Masuk cepat dengan Gmail atau langsung lanjutkan booking tanpa login di bawah.
                  </p>
                </div>
                <GoogleSignInButton
                  nextPath={`/${clinic.slug}/book`}
                  label="Masuk dengan Gmail"
                  className="shrink-0"
                />
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="service_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>1. Pilih Layanan</FormLabel>
                    <FormControl>
                      <select
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        {...field}
                      >
                        {bookableServices.map((service) => {
                          const price = formatCurrencyAmount(
                            service.display_price_amount,
                            service.display_price_currency
                          );
                          return (
                            <option key={service.id} value={service.id}>
                              {service.name} ({service.duration_minutes} min
                              {price ? ` · ${price}` : ""})
                            </option>
                          );
                        })}
                      </select>
                    </FormControl>
                    {selectedService?.description ? (
                      <FormDescription>{selectedService.description}</FormDescription>
                    ) : null}
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="doctor_id"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>2. Pilih Dokter</FormLabel>
                    <FormControl>
                      <select
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        {...field}
                      >
                        {availableDoctors.map((doctor) => (
                          <option key={doctor.id} value={doctor.id}>
                            {doctor.full_name}
                            {doctor.specialty ? ` — ${doctor.specialty}` : ""}
                          </option>
                        ))}
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="space-y-3">
              <div className="space-y-2">
                <div className="max-w-xs space-y-2">
                  <label htmlFor="booking-date" className="text-sm font-medium">
                    3. Pilih Tanggal
                  </label>
                  <Input
                    id="booking-date"
                    type="date"
                    min={minDate}
                    max={maxDate}
                    value={selectedDate}
                    onChange={(event) => setSelectedDate(event.target.value)}
                  />
                </div>

                {nextDates.length > 0 ? (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-xs text-muted-foreground">Slot terdekat tersedia:</span>
                    {nextDates.map((item) => (
                      <Button
                        key={item.available_date}
                        type="button"
                        size="sm"
                        variant={selectedDate === item.available_date ? "default" : "outline"}
                        className="h-7 px-2.5 text-xs"
                        onClick={() => setSelectedDate(item.available_date)}
                      >
                        {item.available_date} ({item.slot_count})
                      </Button>
                    ))}
                  </div>
                ) : null}
              </div>

              <FormField
                control={form.control}
                name="starts_at"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>4. Pilih Jam Tersedia</FormLabel>
                    {slotsLoading ? (
                      <p className="text-sm text-muted-foreground">Memuat slot yang tersedia...</p>
                    ) : slotsError ? (
                      <Alert variant="destructive">
                        <AlertDescription>{slotsError}</AlertDescription>
                      </Alert>
                    ) : slots.length === 0 ? (
                      <p className="text-sm text-muted-foreground">
                        Tidak ada slot kosong di tanggal ini. Silakan pilih tanggal atau dokter
                        lainnya.
                      </p>
                    ) : (
                      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                        {slots.map((slot) => {
                          const selected = watchedStartsAt === slot.starts_at;
                          return (
                            <Button
                              key={slot.starts_at}
                              type="button"
                              size="sm"
                              variant={selected ? "default" : "outline"}
                              className={cn("font-mono text-xs")}
                              onClick={() => field.onChange(slot.starts_at)}
                            >
                              {formatTimeInTimezone(slot.starts_at, clinic.timezone)}
                            </Button>
                          );
                        })}
                      </div>
                    )}
                    {watchedStartsAt ? (
                      <div className="pt-1">
                        <Badge variant="secondary">
                          Jadwal dipilih: {selectedDate} pukul{" "}
                          {formatTimeInTimezone(watchedStartsAt, clinic.timezone)} ({clinic.timezone})
                        </Badge>
                      </div>
                    ) : null}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Separator />

            <div className="space-y-4">
              <h3 className="text-sm font-medium text-foreground">5. Data Kontak Pasien</h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="patient_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nama lengkap</FormLabel>
                      <FormControl>
                        <Input autoComplete="name" placeholder="Nama lengkap Anda" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="patient_phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nomor WhatsApp / HP</FormLabel>
                      <FormControl>
                        <Input
                          type="tel"
                          autoComplete="tel"
                          placeholder="0812..."
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="patient_email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email (opsional)</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        autoComplete="email"
                        placeholder="nama@email.com"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="patient_notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Catatan untuk klinik (opsional)</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={2}
                        placeholder="Contoh: keluhan ringan atau preferensi kunjungan."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </CardContent>
          <CardFooter className="justify-end">
            <Button type="submit" disabled={isSubmitting || !watchedStartsAt}>
              {isSubmitting ? "Mengirim jadwal..." : "Konfirmasi Janji Temu"}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}
