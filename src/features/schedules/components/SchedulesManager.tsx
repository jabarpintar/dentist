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
import {
  createScheduleOverrideAction,
  createWeeklyScheduleAction,
  deleteScheduleOverrideAction,
  deleteWeeklyScheduleAction,
} from "@/features/schedules/actions/schedule-actions";
import type {
  ScheduleDoctorOption,
  ScheduleOverrideItem,
  WeeklyScheduleItem,
} from "@/features/schedules/queries/schedule-queries";
import {
  createScheduleOverrideSchema,
  createWeeklyScheduleSchema,
  DAY_OF_WEEK_LABELS,
  type CreateScheduleOverrideInput,
  type CreateWeeklyScheduleInput,
} from "@/features/schedules/schemas/schedule-schemas";
import type { ClinicRole } from "@/types/database.types";

interface SchedulesManagerProps {
  doctors: ScheduleDoctorOption[];
  weeklySchedules: WeeklyScheduleItem[];
  overrides: ScheduleOverrideItem[];
  clinicTimezone: string;
  role: ClinicRole;
  memberId: string;
  doctorCanManageOwnOverrides: boolean;
}

function formatTime(value: string): string {
  return value.slice(0, 5);
}

const WEEKLY_FIELDS = new Set<keyof CreateWeeklyScheduleInput>([
  "doctor_id",
  "day_of_week",
  "start_time",
  "end_time",
]);

const OVERRIDE_FIELDS = new Set<keyof CreateScheduleOverrideInput>([
  "doctor_id",
  "override_date",
  "is_day_off",
  "start_time",
  "end_time",
  "reason",
]);

export function SchedulesManager({
  doctors,
  weeklySchedules,
  overrides,
  clinicTimezone,
  role,
  memberId,
  doctorCanManageOwnOverrides,
}: SchedulesManagerProps) {
  const router = useRouter();
  const [selectedDoctorId, setSelectedDoctorId] = React.useState<string>(() => {
    if (role === "doctor") {
      const assigned = doctors.find((doctor) => doctor.member_id === memberId);
      if (assigned) {
        return assigned.id;
      }
    }
    return doctors[0]?.id ?? "";
  });

  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const selectedDoctor = doctors.find((doctor) => doctor.id === selectedDoctorId) ?? null;
  const canManageWeekly = role === "clinic_admin";
  const canManageOverridesForSelected =
    role === "clinic_admin" ||
    (role === "doctor" &&
      doctorCanManageOwnOverrides &&
      selectedDoctor?.member_id === memberId);

  const weeklyForm = useForm<CreateWeeklyScheduleInput>({
    resolver: zodResolver(createWeeklyScheduleSchema),
    defaultValues: {
      doctor_id: selectedDoctorId,
      day_of_week: 1,
      start_time: "09:00",
      end_time: "17:00",
    },
  });

  const overrideForm = useForm<CreateScheduleOverrideInput>({
    resolver: zodResolver(createScheduleOverrideSchema),
    defaultValues: {
      doctor_id: selectedDoctorId,
      override_date: "",
      is_day_off: true,
      start_time: "09:00",
      end_time: "13:00",
      reason: "",
    },
  });

  React.useEffect(() => {
    weeklyForm.setValue("doctor_id", selectedDoctorId);
    overrideForm.setValue("doctor_id", selectedDoctorId);
  }, [selectedDoctorId, weeklyForm, overrideForm]);

  const isDayOff = overrideForm.watch("is_day_off");

  const doctorWeeklySchedules = weeklySchedules.filter(
    (item) => item.doctor_id === selectedDoctorId
  );
  const doctorOverrides = overrides.filter((item) => item.doctor_id === selectedDoctorId);

  function onAddWeekly(values: CreateWeeklyScheduleInput) {
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await createWeeklyScheduleAction({
        ...values,
        doctor_id: selectedDoctorId,
      });

      if (!result.ok) {
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            const firstMessage = messages[0];
            if (firstMessage && WEEKLY_FIELDS.has(field as keyof CreateWeeklyScheduleInput)) {
              weeklyForm.setError(field as keyof CreateWeeklyScheduleInput, {
                message: firstMessage,
              });
            }
          }
        }
        setErrorMessage(result.message);
        return;
      }

      setStatusMessage("Weekly schedule block added.");
      router.refresh();
    });
  }

  function onDeleteWeekly(id: string) {
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await deleteWeeklyScheduleAction({ id });
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      setStatusMessage("Weekly schedule block removed.");
      router.refresh();
    });
  }

  function onAddOverride(values: CreateScheduleOverrideInput) {
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await createScheduleOverrideAction({
        ...values,
        doctor_id: selectedDoctorId,
      });

      if (!result.ok) {
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            const firstMessage = messages[0];
            if (firstMessage && OVERRIDE_FIELDS.has(field as keyof CreateScheduleOverrideInput)) {
              overrideForm.setError(field as keyof CreateScheduleOverrideInput, {
                message: firstMessage,
              });
            }
          }
        }
        setErrorMessage(result.message);
        return;
      }

      setStatusMessage("Schedule override saved.");
      overrideForm.reset({
        doctor_id: selectedDoctorId,
        override_date: "",
        is_day_off: true,
        start_time: "09:00",
        end_time: "13:00",
        reason: "",
      });
      router.refresh();
    });
  }

  function onDeleteOverride(id: string) {
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await deleteScheduleOverrideAction({ id });
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      setStatusMessage("Schedule override removed.");
      router.refresh();
    });
  }

  if (doctors.length === 0) {
    return (
      <Alert>
        <AlertDescription>
          Add at least one doctor on the Doctors page before configuring schedules.
        </AlertDescription>
      </Alert>
    );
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

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Select Doctor</CardTitle>
          <CardDescription>
            All working hours are evaluated in the clinic timezone ({clinicTimezone}).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <select
            aria-label="Select doctor"
            className="flex h-10 w-full max-w-md rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            value={selectedDoctorId}
            onChange={(event) => {
              setSelectedDoctorId(event.target.value);
              setErrorMessage(null);
              setStatusMessage(null);
            }}
          >
            {doctors.map((doctor) => (
              <option key={doctor.id} value={doctor.id}>
                {doctor.full_name}
                {doctor.is_active ? "" : " (Inactive)"}
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Weekly Working Hours</CardTitle>
            <CardDescription>
              Recurring weekly blocks for {selectedDoctor?.full_name ?? "selected doctor"}. Multiple
              blocks per day are supported.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {doctorWeeklySchedules.length === 0 ? (
              <p className="text-sm text-muted-foreground">No weekly blocks configured yet.</p>
            ) : (
              <div className="divide-y divide-border">
                {doctorWeeklySchedules.map((block) => (
                  <div
                    key={block.id}
                    className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-2 text-sm">
                      <Badge variant="outline">
                        {DAY_OF_WEEK_LABELS[block.day_of_week] ?? `Day ${block.day_of_week}`}
                      </Badge>
                      <span className="font-medium">
                        {formatTime(block.start_time)} – {formatTime(block.end_time)}
                      </span>
                    </div>
                    {canManageWeekly ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onDeleteWeekly(block.id)}
                        disabled={isPending}
                      >
                        Remove
                      </Button>
                    ) : null}
                  </div>
                ))}
              </div>
            )}

            {canManageWeekly ? (
              <Form {...weeklyForm}>
                <form
                  onSubmit={weeklyForm.handleSubmit(onAddWeekly)}
                  className="space-y-3 border-t border-border pt-4"
                  noValidate
                >
                  <FormField
                    control={weeklyForm.control}
                    name="day_of_week"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Day of week</FormLabel>
                        <FormControl>
                          <select
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                            value={String(field.value)}
                            onChange={(event) => field.onChange(Number(event.target.value))}
                          >
                            {DAY_OF_WEEK_LABELS.map((label, dayIndex) => (
                              <option key={label} value={dayIndex}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <FormField
                      control={weeklyForm.control}
                      name="start_time"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Start time</FormLabel>
                          <FormControl>
                            <Input type="time" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={weeklyForm.control}
                      name="end_time"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>End time</FormLabel>
                          <FormControl>
                            <Input type="time" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <CardFooter className="px-0 pb-0 pt-2">
                    <Button type="submit" size="sm" disabled={isPending}>
                      {isPending ? "Adding..." : "Add weekly block"}
                    </Button>
                  </CardFooter>
                </form>
              </Form>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Date Overrides</CardTitle>
            <CardDescription>
              Mark holidays/days off or define custom working hours for specific dates.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {doctorOverrides.length === 0 ? (
              <p className="text-sm text-muted-foreground">No date overrides configured.</p>
            ) : (
              <div className="divide-y divide-border">
                {doctorOverrides.map((override) => (
                  <div
                    key={override.id}
                    className="flex items-start justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="space-y-1 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{override.override_date}</span>
                        {override.is_day_off ? (
                          <Badge variant="secondary">Day off</Badge>
                        ) : (
                          <Badge variant="outline">
                            {override.start_time ? formatTime(override.start_time) : ""} –{" "}
                            {override.end_time ? formatTime(override.end_time) : ""}
                          </Badge>
                        )}
                      </div>
                      {override.reason ? (
                        <p className="text-xs text-muted-foreground">{override.reason}</p>
                      ) : null}
                    </div>
                    {canManageOverridesForSelected ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onDeleteOverride(override.id)}
                        disabled={isPending}
                      >
                        Remove
                      </Button>
                    ) : null}
                  </div>
                ))}
              </div>
            )}

            {canManageOverridesForSelected ? (
              <Form {...overrideForm}>
                <form
                  onSubmit={overrideForm.handleSubmit(onAddOverride)}
                  className="space-y-3 border-t border-border pt-4"
                  noValidate
                >
                  <FormField
                    control={overrideForm.control}
                    name="override_date"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Date</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={overrideForm.control}
                    name="is_day_off"
                    render={({ field }) => (
                      <FormItem className="flex flex-row items-center gap-2.5 space-y-0">
                        <FormControl>
                          <input
                            type="checkbox"
                            className="h-4 w-4 rounded border-input accent-primary"
                            checked={field.value}
                            onChange={(event) => field.onChange(event.target.checked)}
                          />
                        </FormControl>
                        <FormLabel className="font-normal">Full day off</FormLabel>
                      </FormItem>
                    )}
                  />

                  {!isDayOff ? (
                    <div className="grid grid-cols-2 gap-3">
                      <FormField
                        control={overrideForm.control}
                        name="start_time"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Start time</FormLabel>
                            <FormControl>
                              <Input type="time" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={overrideForm.control}
                        name="end_time"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>End time</FormLabel>
                            <FormControl>
                              <Input type="time" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  ) : null}

                  <FormField
                    control={overrideForm.control}
                    name="reason"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Reason (optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="Holiday, conference, extended clinic hours" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <CardFooter className="px-0 pb-0 pt-2">
                    <Button type="submit" size="sm" disabled={isPending}>
                      {isPending ? "Saving..." : "Add override"}
                    </Button>
                  </CardFooter>
                </form>
              </Form>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
