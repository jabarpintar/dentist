"use client";

import * as React from "react";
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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createManualAppointmentAction,
  rescheduleAppointmentAction,
  updateAppointmentStatusAction,
} from "@/features/appointments/actions/appointment-actions";
import { AppointmentDayTimeline } from "@/features/appointments/components/AppointmentDayTimeline";
import type {
  AppointmentBookingContext,
  AppointmentListItem,
} from "@/features/appointments/queries/appointment-queries";
import {
  createManualAppointmentSchema,
  type CreateManualAppointmentInput,
} from "@/features/appointments/schemas/appointment-schemas";
import {
  getAvailableSlotsAction,
  type AvailableSlot,
} from "@/features/booking/actions/booking-actions";
import { APPOINTMENT_STATUSES, APPOINTMENT_STATUS_LABELS } from "@/lib/constants/clinic";
import {
  formatDateTimeInTimezone,
  formatTimeInTimezone,
  getTodayIsoInTimezone,
} from "@/lib/utils/date";
import { buildWhatsAppReminderUrl } from "@/lib/utils/whatsapp";
import type { AppointmentStatus, ClinicRole } from "@/types/database.types";

interface AppointmentsManagerProps {
  appointments: AppointmentListItem[];
  bookingContext: AppointmentBookingContext;
  clinicName: string;
  clinicSlug: string;
  clinicTimezone: string;
  role: ClinicRole;
  todayIso: string;
}

const MANUAL_FIELDS = new Set<keyof CreateManualAppointmentInput>([
  "service_id",
  "doctor_id",
  "starts_at",
  "status",
  "patient_id",
  "patient_name",
  "patient_phone",
  "patient_email",
  "patient_notes",
]);

export function AppointmentsManager({
  appointments,
  bookingContext,
  clinicName,
  clinicSlug,
  clinicTimezone,
  role,
  todayIso,
}: AppointmentsManagerProps) {
  const router = useRouter();
  const canCreateOrReschedule = role === "clinic_admin" || role === "receptionist";

  const [viewMode, setViewMode] = React.useState<"list" | "day">("list");
  const [filterDate, setFilterDate] = React.useState("");
  const [filterDoctorId, setFilterDoctorId] = React.useState("");
  const [filterStatus, setFilterStatus] = React.useState<string>("");

  const [showCreateForm, setShowCreateForm] = React.useState(false);
  const [manualDate, setManualDate] = React.useState(todayIso);
  const [manualSlots, setManualSlots] = React.useState<AvailableSlot[]>([]);
  const [manualSlotsLoading, setManualSlotsLoading] = React.useState(false);

  const [reschedulingId, setReschedulingId] = React.useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = React.useState(todayIso);
  const [rescheduleSlots, setRescheduleSlots] = React.useState<AvailableSlot[]>([]);
  const [rescheduleSlotsLoading, setRescheduleSlotsLoading] = React.useState(false);
  const [selectedRescheduleSlot, setSelectedRescheduleSlot] = React.useState("");

  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const activeServices = React.useMemo(() => {
    const paired = new Set(bookingContext.doctorServices.map((pair) => pair.service_id));
    return bookingContext.services.filter((s) => s.is_active && paired.has(s.id));
  }, [bookingContext]);

  const getDoctorsForService = React.useCallback(
    (serviceId: string) => {
      const allowed = new Set(
        bookingContext.doctorServices
          .filter((pair) => pair.service_id === serviceId)
          .map((pair) => pair.doctor_id)
      );
      return bookingContext.doctors.filter((d) => d.is_active && allowed.has(d.id));
    },
    [bookingContext]
  );

  const defaultServiceId = activeServices[0]?.id ?? "";
  const defaultDoctorId = getDoctorsForService(defaultServiceId)[0]?.id ?? "";

  const form = useForm<CreateManualAppointmentInput>({
    resolver: zodResolver(createManualAppointmentSchema),
    defaultValues: {
      service_id: defaultServiceId,
      doctor_id: defaultDoctorId,
      starts_at: "",
      status: "confirmed",
      patient_id: "",
      patient_name: "",
      patient_phone: "",
      patient_email: "",
      patient_notes: "",
    },
  });

  const watchedServiceId = form.watch("service_id");
  const watchedDoctorId = form.watch("doctor_id");
  const watchedPatientId = form.watch("patient_id");
  const watchedStartsAt = form.watch("starts_at");

  const availableDoctors = React.useMemo(
    () => getDoctorsForService(watchedServiceId),
    [watchedServiceId, getDoctorsForService]
  );

  React.useEffect(() => {
    if (!watchedServiceId) {
      return;
    }
    if (!availableDoctors.some((doctor) => doctor.id === watchedDoctorId)) {
      form.setValue("doctor_id", availableDoctors[0]?.id ?? "");
      form.setValue("starts_at", "");
    }
  }, [watchedServiceId, watchedDoctorId, availableDoctors, form]);

  React.useEffect(() => {
    if (!showCreateForm || !watchedServiceId || !watchedDoctorId || !manualDate) {
      return;
    }
    let cancelled = false;
    setManualSlotsLoading(true);
    form.setValue("starts_at", "");

    void getAvailableSlotsAction({
      slug: clinicSlug,
      service_id: watchedServiceId,
      doctor_id: watchedDoctorId,
      date: manualDate,
    }).then((result) => {
      if (cancelled) {
        return;
      }
      setManualSlotsLoading(false);
      setManualSlots(result.ok ? result.data : []);
    });

    return () => {
      cancelled = true;
    };
  }, [showCreateForm, clinicSlug, watchedServiceId, watchedDoctorId, manualDate, form]);

  const reschedulingAppointment = appointments.find((item) => item.id === reschedulingId) ?? null;

  React.useEffect(() => {
    if (!reschedulingAppointment || !rescheduleDate) {
      return;
    }
    let cancelled = false;
    setRescheduleSlotsLoading(true);
    setSelectedRescheduleSlot("");

    void getAvailableSlotsAction({
      slug: clinicSlug,
      service_id: reschedulingAppointment.service_id,
      doctor_id: reschedulingAppointment.doctor_id,
      date: rescheduleDate,
    }).then((result) => {
      if (cancelled) {
        return;
      }
      setRescheduleSlotsLoading(false);
      setRescheduleSlots(result.ok ? result.data : []);
    });

    return () => {
      cancelled = true;
    };
  }, [reschedulingAppointment, clinicSlug, rescheduleDate]);

  const filteredAppointments = React.useMemo(() => {
    return appointments.filter((item) => {
      if (filterDoctorId && item.doctor_id !== filterDoctorId) {
        return false;
      }
      if (filterStatus && item.status !== filterStatus) {
        return false;
      }
      if (filterDate) {
        const itemDate = getTodayIsoInTimezone(clinicTimezone, new Date(item.starts_at));
        if (itemDate !== filterDate) {
          return false;
        }
      }
      return true;
    });
  }, [appointments, filterDoctorId, filterStatus, filterDate, clinicTimezone]);

  function onCreateManual(values: CreateManualAppointmentInput) {
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await createManualAppointmentAction(values);
      if (!result.ok) {
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            const firstMessage = messages[0];
            if (firstMessage && MANUAL_FIELDS.has(field as keyof CreateManualAppointmentInput)) {
              form.setError(field as keyof CreateManualAppointmentInput, { message: firstMessage });
            }
          }
        }
        setErrorMessage(result.message);
        return;
      }

      setStatusMessage("Manual appointment created.");
      setShowCreateForm(false);
      form.reset({
        service_id: defaultServiceId,
        doctor_id: defaultDoctorId,
        starts_at: "",
        status: "confirmed",
        patient_id: "",
        patient_name: "",
        patient_phone: "",
        patient_email: "",
        patient_notes: "",
      });
      router.refresh();
    });
  }

  function onStatusChange(id: string, nextStatus: AppointmentStatus) {
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await updateAppointmentStatusAction({ id, status: nextStatus });
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }
      setStatusMessage(`Status updated to ${APPOINTMENT_STATUS_LABELS[nextStatus]}.`);
      router.refresh();
    });
  }

  function onConfirmReschedule() {
    if (!reschedulingId || !selectedRescheduleSlot) {
      return;
    }
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await rescheduleAppointmentAction({
        id: reschedulingId,
        starts_at: selectedRescheduleSlot,
      });
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }
      setStatusMessage("Appointment rescheduled.");
      setReschedulingId(null);
      setSelectedRescheduleSlot("");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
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

      <div className="flex flex-wrap items-end justify-between gap-4 rounded-lg border border-border bg-background p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <label htmlFor="filter-date" className="text-xs font-medium text-muted-foreground">
              Date ({clinicTimezone})
            </label>
            <Input
              id="filter-date"
              type="date"
              className="h-9 w-40"
              value={filterDate}
              onChange={(event) => setFilterDate(event.target.value)}
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="filter-doctor" className="text-xs font-medium text-muted-foreground">
              Doctor
            </label>
            <select
              id="filter-doctor"
              className="flex h-9 rounded-md border border-input bg-background px-3 text-sm"
              value={filterDoctorId}
              onChange={(event) => setFilterDoctorId(event.target.value)}
            >
              <option value="">All doctors</option>
              {bookingContext.doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  {doctor.full_name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="filter-status" className="text-xs font-medium text-muted-foreground">
              Status
            </label>
            <select
              id="filter-status"
              className="flex h-9 rounded-md border border-input bg-background px-3 text-sm"
              value={filterStatus}
              onChange={(event) => setFilterStatus(event.target.value)}
            >
              <option value="">All statuses</option>
              {APPOINTMENT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {APPOINTMENT_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          </div>

          {filterDate || filterDoctorId || filterStatus ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setFilterDate("");
                setFilterDoctorId("");
                setFilterStatus("");
              }}
            >
              Reset
            </Button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-border bg-muted/40 p-0.5">
            <Button
              type="button"
              size="sm"
              variant={viewMode === "list" ? "default" : "ghost"}
              className="h-8 px-3 text-xs"
              onClick={() => setViewMode("list")}
            >
              List View
            </Button>
            <Button
              type="button"
              size="sm"
              variant={viewMode === "day" ? "default" : "ghost"}
              className="h-8 px-3 text-xs"
              onClick={() => setViewMode("day")}
            >
              Day Schedule
            </Button>
          </div>

          {canCreateOrReschedule ? (
            <Button
              type="button"
              size="sm"
              onClick={() => setShowCreateForm((prev) => !prev)}
              disabled={activeServices.length === 0}
            >
              {showCreateForm ? "Close manual booking" : "New manual booking"}
            </Button>
          ) : null}
        </div>
      </div>

      {canCreateOrReschedule && showCreateForm ? (
        <Card>
          <CardHeader>
            <CardTitle>Create Manual Appointment</CardTitle>
            <CardDescription>
              Book a walk-in or phone appointment using real-time doctor availability.
            </CardDescription>
          </CardHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onCreateManual)} noValidate>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <FormField
                    control={form.control}
                    name="service_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Service</FormLabel>
                        <FormControl>
                          <select
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            {...field}
                          >
                            {activeServices.map((service) => (
                              <option key={service.id} value={service.id}>
                                {service.name} ({service.duration_minutes} min)
                              </option>
                            ))}
                          </select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="doctor_id"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Doctor</FormLabel>
                        <FormControl>
                          <select
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            {...field}
                          >
                            {availableDoctors.map((doctor) => (
                              <option key={doctor.id} value={doctor.id}>
                                {doctor.full_name}
                              </option>
                            ))}
                          </select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="status"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Initial status</FormLabel>
                        <FormControl>
                          <select
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            {...field}
                          >
                            <option value="confirmed">Confirmed</option>
                            <option value="pending">Pending</option>
                          </select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="space-y-2">
                    <label htmlFor="manual-date" className="text-sm font-medium">
                      Date
                    </label>
                    <Input
                      id="manual-date"
                      type="date"
                      min={todayIso}
                      value={manualDate}
                      onChange={(event) => setManualDate(event.target.value)}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <FormField
                      control={form.control}
                      name="starts_at"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Open slots ({clinicTimezone})</FormLabel>
                          {manualSlotsLoading ? (
                            <p className="text-sm text-muted-foreground">Loading slots...</p>
                          ) : manualSlots.length === 0 ? (
                            <p className="text-sm text-muted-foreground">
                              No open slots on this date.
                            </p>
                          ) : (
                            <div className="flex flex-wrap gap-2">
                              {manualSlots.map((slot) => (
                                <Button
                                  key={slot.starts_at}
                                  type="button"
                                  size="sm"
                                  variant={
                                    watchedStartsAt === slot.starts_at ? "default" : "outline"
                                  }
                                  className="font-mono text-xs"
                                  onClick={() => field.onChange(slot.starts_at)}
                                >
                                  {formatTimeInTimezone(slot.starts_at, clinicTimezone)}
                                </Button>
                              ))}
                            </div>
                          )}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <FormField
                  control={form.control}
                  name="patient_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Existing patient (or leave blank to add new)</FormLabel>
                      <FormControl>
                        <select
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                          {...field}
                        >
                          <option value="">Create new patient</option>
                          {bookingContext.patients.map((patient) => (
                            <option key={patient.id} value={patient.id}>
                              {patient.full_name} ({patient.phone})
                            </option>
                          ))}
                        </select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {!watchedPatientId ? (
                  <div className="grid gap-4 sm:grid-cols-3">
                    <FormField
                      control={form.control}
                      name="patient_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Patient name</FormLabel>
                          <FormControl>
                            <Input placeholder="Full name" {...field} />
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
                          <FormLabel>Phone</FormLabel>
                          <FormControl>
                            <Input type="tel" placeholder="+62812..." {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="patient_email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email (optional)</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="patient@example.com" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                ) : null}

                <FormField
                  control={form.control}
                  name="patient_notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes (optional)</FormLabel>
                      <FormControl>
                        <Textarea rows={2} placeholder="Booking notes" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
              <CardFooter className="justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreateForm(false)}
                  disabled={isPending}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isPending || !watchedStartsAt}>
                  {isPending ? "Saving..." : "Create appointment"}
                </Button>
              </CardFooter>
            </form>
          </Form>
        </Card>
      ) : null}

      {viewMode === "day" ? (
        <AppointmentDayTimeline
          appointments={appointments}
          doctors={bookingContext.doctors}
          clinicTimezone={clinicTimezone}
          todayIso={todayIso}
          isPending={isPending}
          onStatusChange={onStatusChange}
        />
      ) : (
      <Card>
        <CardHeader>
          <CardTitle>Appointments ({filteredAppointments.length})</CardTitle>
          <CardDescription>
            Showing clinic appointments in {clinicTimezone}. Update status or reschedule active
            bookings below.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredAppointments.length === 0 ? (
            <p className="text-sm text-muted-foreground">No appointments match the current filter.</p>
          ) : (
            <div className="divide-y divide-border">
              {filteredAppointments.map((appointment) => (
                <div key={appointment.id} className="space-y-3 py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="space-y-1 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-foreground">
                          {formatDateTimeInTimezone(appointment.starts_at, clinicTimezone)} –{" "}
                          {formatTimeInTimezone(appointment.ends_at, clinicTimezone)}
                        </span>
                        <Badge variant="secondary">
                          {APPOINTMENT_STATUS_LABELS[appointment.status]}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {appointment.source === "public_booking" ? "Public" : "Dashboard"}
                        </Badge>
                      </div>
                      <p className="text-foreground">
                        <span className="font-medium">{appointment.patient_name}</span> (
                        {appointment.patient_phone}) · {appointment.service_name} with{" "}
                        {appointment.doctor_name}
                      </p>
                      {appointment.patient_notes ? (
                        <p className="text-xs text-muted-foreground">
                          Note: {appointment.patient_notes}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(appointment.status === "pending" ||
                        appointment.status === "confirmed") &&
                      buildWhatsAppReminderUrl({
                        patientPhone: appointment.patient_phone,
                        patientName: appointment.patient_name,
                        clinicName,
                        doctorName: appointment.doctor_name,
                        serviceName: appointment.service_name,
                        formattedDateTime: formatDateTimeInTimezone(
                          appointment.starts_at,
                          clinicTimezone
                        ),
                        clinicTimezone,
                      }) ? (
                        <Button asChild variant="outline" size="sm">
                          <a
                            href={
                              buildWhatsAppReminderUrl({
                                patientPhone: appointment.patient_phone,
                                patientName: appointment.patient_name,
                                clinicName,
                                doctorName: appointment.doctor_name,
                                serviceName: appointment.service_name,
                                formattedDateTime: formatDateTimeInTimezone(
                                  appointment.starts_at,
                                  clinicTimezone
                                ),
                                clinicTimezone,
                              }) ?? "#"
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            WhatsApp Reminder
                          </a>
                        </Button>
                      ) : null}

                      <select
                        aria-label={`Status for ${appointment.patient_name}`}
                        className="h-9 rounded-md border border-input bg-background px-2.5 text-xs"
                        value={appointment.status}
                        disabled={isPending}
                        onChange={(event) =>
                          onStatusChange(appointment.id, event.target.value as AppointmentStatus)
                        }
                      >
                        {APPOINTMENT_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {APPOINTMENT_STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>

                      {canCreateOrReschedule ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isPending}
                          onClick={() => {
                            if (reschedulingId === appointment.id) {
                              setReschedulingId(null);
                            } else {
                              setReschedulingId(appointment.id);
                              setRescheduleDate(
                                getTodayIsoInTimezone(clinicTimezone, new Date(appointment.starts_at))
                              );
                            }
                          }}
                        >
                          {reschedulingId === appointment.id ? "Close" : "Reschedule"}
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  {canCreateOrReschedule && reschedulingId === appointment.id ? (
                    <div className="space-y-3 rounded-md border border-border bg-muted/30 p-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <label
                          htmlFor={`reschedule-date-${appointment.id}`}
                          className="text-xs font-medium"
                        >
                          New date
                        </label>
                        <Input
                          id={`reschedule-date-${appointment.id}`}
                          type="date"
                          min={todayIso}
                          className="h-9 w-40"
                          value={rescheduleDate}
                          onChange={(event) => setRescheduleDate(event.target.value)}
                        />
                      </div>

                      {rescheduleSlotsLoading ? (
                        <p className="text-xs text-muted-foreground">Loading available slots...</p>
                      ) : rescheduleSlots.length === 0 ? (
                        <p className="text-xs text-muted-foreground">
                          No open slots available for this doctor on {rescheduleDate}.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {rescheduleSlots.map((slot) => (
                            <Button
                              key={slot.starts_at}
                              type="button"
                              size="sm"
                              variant={
                                selectedRescheduleSlot === slot.starts_at ? "default" : "outline"
                              }
                              className="font-mono text-xs"
                              onClick={() => setSelectedRescheduleSlot(slot.starts_at)}
                            >
                              {formatTimeInTimezone(slot.starts_at, clinicTimezone)}
                            </Button>
                          ))}
                        </div>
                      )}

                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={isPending || !selectedRescheduleSlot}
                          onClick={onConfirmReschedule}
                        >
                          {isPending ? "Rescheduling..." : "Confirm new slot"}
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
      )}
    </div>
  );
}
