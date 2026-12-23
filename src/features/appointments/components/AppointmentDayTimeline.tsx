"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { AppointmentListItem } from "@/features/appointments/queries/appointment-queries";
import { APPOINTMENT_STATUSES, APPOINTMENT_STATUS_LABELS } from "@/lib/constants/clinic";
import {
  addDaysToIsoDate,
  formatTimeInTimezone,
  getTodayIsoInTimezone,
} from "@/lib/utils/date";
import type { AppointmentStatus } from "@/types/database.types";

interface AppointmentDayTimelineProps {
  appointments: AppointmentListItem[];
  doctors: Array<{ id: string; full_name: string; is_active: boolean }>;
  clinicTimezone: string;
  todayIso: string;
  isPending: boolean;
  onStatusChange: (id: string, status: AppointmentStatus) => void;
}

export function AppointmentDayTimeline({
  appointments,
  doctors,
  clinicTimezone,
  todayIso,
  isPending,
  onStatusChange,
}: AppointmentDayTimelineProps) {
  const [selectedDate, setSelectedDate] = React.useState(todayIso);

  const dayAppointments = React.useMemo(() => {
    return appointments
      .filter(
        (item) => getTodayIsoInTimezone(clinicTimezone, new Date(item.starts_at)) === selectedDate
      )
      .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());
  }, [appointments, clinicTimezone, selectedDate]);

  const visibleDoctors = React.useMemo(() => {
    const doctorIdsWithAppts = new Set(dayAppointments.map((a) => a.doctor_id));
    return doctors.filter((doctor) => doctor.is_active || doctorIdsWithAppts.has(doctor.id));
  }, [doctors, dayAppointments]);

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Day Schedule by Doctor</CardTitle>
          <CardDescription>
            {dayAppointments.length} appointment{dayAppointments.length === 1 ? "" : "s"} on{" "}
            {selectedDate} ({clinicTimezone})
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSelectedDate((prev) => addDaysToIsoDate(prev, -1))}
            aria-label="Previous day"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Input
            type="date"
            aria-label="Schedule date"
            className="h-9 w-40"
            value={selectedDate}
            onChange={(event) => setSelectedDate(event.target.value)}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSelectedDate((prev) => addDaysToIsoDate(prev, 1))}
            aria-label="Next day"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setSelectedDate(todayIso)}
          >
            Today
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {visibleDoctors.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active doctors found.</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleDoctors.map((doctor) => {
              const items = dayAppointments.filter((a) => a.doctor_id === doctor.id);
              return (
                <div
                  key={doctor.id}
                  className="flex flex-col rounded-lg border border-border bg-muted/20 p-3"
                >
                  <div className="mb-3 flex items-center justify-between border-b border-border pb-2">
                    <h3 className="font-medium text-foreground">{doctor.full_name}</h3>
                    <Badge variant="outline" className="text-xs">
                      {items.length}
                    </Badge>
                  </div>

                  {items.length === 0 ? (
                    <p className="py-4 text-center text-xs text-muted-foreground">
                      No appointments scheduled
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {items.map((appt) => (
                        <div
                          key={appt.id}
                          className="space-y-1.5 rounded-md border border-border bg-background p-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-semibold text-foreground">
                              {formatTimeInTimezone(appt.starts_at, clinicTimezone)} –{" "}
                              {formatTimeInTimezone(appt.ends_at, clinicTimezone)}
                            </span>
                            <Badge variant="secondary" className="text-[11px]">
                              {APPOINTMENT_STATUS_LABELS[appt.status]}
                            </Badge>
                          </div>
                          <p className="font-medium text-foreground">{appt.patient_name}</p>
                          <p className="text-muted-foreground">
                            {appt.service_name} · {appt.patient_phone}
                          </p>
                          <select
                            aria-label={`Status for ${appt.patient_name}`}
                            className="mt-1 h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                            value={appt.status}
                            disabled={isPending}
                            onChange={(event) =>
                              onStatusChange(appt.id, event.target.value as AppointmentStatus)
                            }
                          >
                            {APPOINTMENT_STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {APPOINTMENT_STATUS_LABELS[status]}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
