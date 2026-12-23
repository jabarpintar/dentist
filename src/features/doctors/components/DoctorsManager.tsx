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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createDoctorAction,
  toggleDoctorActiveAction,
  updateDoctorAction,
} from "@/features/doctors/actions/doctor-actions";
import type {
  DoctorListItem,
  LinkableClinicMember,
} from "@/features/doctors/queries/doctor-queries";
import { doctorFormSchema, type DoctorFormInput } from "@/features/doctors/schemas/doctor-schemas";
import { CLINIC_ROLE_LABELS } from "@/lib/constants/clinic";

interface ServiceOption {
  id: string;
  name: string;
  is_active: boolean;
}

interface DoctorsManagerProps {
  doctors: DoctorListItem[];
  services: ServiceOption[];
  members: LinkableClinicMember[];
  canManage: boolean;
}

const DOCTOR_FIELDS = new Set<keyof DoctorFormInput>([
  "full_name",
  "specialty",
  "bio",
  "member_id",
  "service_ids",
]);

const EMPTY_VALUES: DoctorFormInput = {
  full_name: "",
  specialty: "",
  bio: "",
  member_id: "",
  service_ids: [],
};

export function DoctorsManager({
  doctors,
  services,
  members,
  canManage,
}: DoctorsManagerProps) {
  const router = useRouter();
  const [editingDoctor, setEditingDoctor] = React.useState<DoctorListItem | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const form = useForm<DoctorFormInput>({
    resolver: zodResolver(doctorFormSchema),
    defaultValues: EMPTY_VALUES,
  });

  const serviceNameById = React.useMemo(
    () => new Map(services.map((service) => [service.id, service.name])),
    [services]
  );

  const memberById = React.useMemo(
    () => new Map(members.map((member) => [member.id, member])),
    [members]
  );

  function startEdit(doctor: DoctorListItem) {
    setFormError(null);
    setStatusMessage(null);
    setEditingDoctor(doctor);
    form.reset({
      full_name: doctor.full_name,
      specialty: doctor.specialty ?? "",
      bio: doctor.bio ?? "",
      member_id: doctor.member_id ?? "",
      service_ids: doctor.service_ids,
    });
  }

  function resetForm() {
    setEditingDoctor(null);
    setFormError(null);
    form.reset(EMPTY_VALUES);
  }

  function onSubmit(values: DoctorFormInput) {
    setFormError(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = editingDoctor
        ? await updateDoctorAction({ ...values, id: editingDoctor.id })
        : await createDoctorAction(values);

      if (!result.ok) {
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            const firstMessage = messages[0];
            if (firstMessage && DOCTOR_FIELDS.has(field as keyof DoctorFormInput)) {
              form.setError(field as keyof DoctorFormInput, { message: firstMessage });
            }
          }
        }
        setFormError(result.message);
        return;
      }

      setStatusMessage(editingDoctor ? "Doctor updated." : "Doctor added.");
      resetForm();
      router.refresh();
    });
  }

  function handleToggleActive(doctor: DoctorListItem) {
    setFormError(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await toggleDoctorActiveAction({
        id: doctor.id,
        is_active: !doctor.is_active,
      });

      if (!result.ok) {
        setFormError(result.message);
        return;
      }

      setStatusMessage(
        result.data.is_active ? `${doctor.full_name} activated.` : `${doctor.full_name} deactivated.`
      );
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {formError ? (
        <Alert variant="destructive">
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      ) : null}

      {statusMessage ? (
        <Alert>
          <AlertDescription>{statusMessage}</AlertDescription>
        </Alert>
      ) : null}

      {canManage ? (
        <Card>
          <CardHeader>
            <CardTitle>{editingDoctor ? `Edit ${editingDoctor.full_name}` : "Add Doctor"}</CardTitle>
            <CardDescription>
              Create bookable dentist profiles and assign the services they perform.
            </CardDescription>
          </CardHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="full_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full name</FormLabel>
                        <FormControl>
                          <Input placeholder="drg. Nadia Putri" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="specialty"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Specialty (optional)</FormLabel>
                        <FormControl>
                          <Input placeholder="General Dentist, Orthodontics" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="member_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Linked staff account (optional)</FormLabel>
                      <FormControl>
                        <select
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                          {...field}
                        >
                          <option value="">Not linked</option>
                          {members.map((member) => (
                            <option key={member.id} value={member.id}>
                              {member.full_name} ({CLINIC_ROLE_LABELS[member.role]})
                            </option>
                          ))}
                        </select>
                      </FormControl>
                      <FormDescription>
                        Link to a clinic staff member if this doctor signs in to manage their own
                        schedule overrides or appointments.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="bio"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bio (optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          rows={2}
                          placeholder="Brief experience or focus areas shown to patients."
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="service_ids"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Assigned services</FormLabel>
                      {services.length === 0 ? (
                        <FormDescription>
                          No services created yet. Add services first to assign them to doctors.
                        </FormDescription>
                      ) : (
                        <div className="grid gap-2 sm:grid-cols-2">
                          {services.map((service) => {
                            const checked = field.value.includes(service.id);
                            return (
                              <label
                                key={service.id}
                                className="flex cursor-pointer items-center gap-2.5 rounded-md border border-border px-3 py-2 text-sm"
                              >
                                <input
                                  type="checkbox"
                                  className="h-4 w-4 rounded border-input accent-primary"
                                  checked={checked}
                                  onChange={(event) => {
                                    if (event.target.checked) {
                                      field.onChange([...field.value, service.id]);
                                    } else {
                                      field.onChange(
                                        field.value.filter((id) => id !== service.id)
                                      );
                                    }
                                  }}
                                />
                                <span className="truncate">{service.name}</span>
                                {!service.is_active ? (
                                  <Badge variant="outline" className="ml-auto text-xs">
                                    Inactive
                                  </Badge>
                                ) : null}
                              </label>
                            );
                          })}
                        </div>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
              <CardFooter className="justify-end gap-2">
                {editingDoctor ? (
                  <Button type="button" variant="outline" onClick={resetForm} disabled={isPending}>
                    Cancel edit
                  </Button>
                ) : null}
                <Button type="submit" disabled={isPending}>
                  {isPending
                    ? "Saving..."
                    : editingDoctor
                      ? "Update doctor"
                      : "Add doctor"}
                </Button>
              </CardFooter>
            </form>
          </Form>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Clinic Doctors ({doctors.length})</CardTitle>
          <CardDescription>
            Active doctors appear on your public booking page when they have assigned services and
            working hours.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {doctors.length === 0 ? (
            <p className="text-sm text-muted-foreground">No doctors added yet.</p>
          ) : (
            <div className="divide-y divide-border">
              {doctors.map((doctor) => {
                const linkedMember = doctor.member_id ? memberById.get(doctor.member_id) : null;
                return (
                  <div
                    key={doctor.id}
                    className="flex flex-col justify-between gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-medium text-foreground">{doctor.full_name}</h3>
                        <Badge variant={doctor.is_active ? "default" : "secondary"}>
                          {doctor.is_active ? "Active" : "Inactive"}
                        </Badge>
                        {doctor.specialty ? (
                          <span className="text-sm text-muted-foreground">{doctor.specialty}</span>
                        ) : null}
                      </div>

                      {doctor.bio ? (
                        <p className="text-sm text-muted-foreground">{doctor.bio}</p>
                      ) : null}

                      {linkedMember ? (
                        <p className="text-xs text-muted-foreground">
                          Linked staff: {linkedMember.full_name} (
                          {CLINIC_ROLE_LABELS[linkedMember.role]})
                        </p>
                      ) : null}

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {doctor.service_ids.length === 0 ? (
                          <span className="text-xs text-muted-foreground">
                            No services assigned
                          </span>
                        ) : (
                          doctor.service_ids.map((serviceId) => (
                            <Badge key={serviceId} variant="outline" className="text-xs">
                              {serviceNameById.get(serviceId) ?? "Service"}
                            </Badge>
                          ))
                        )}
                      </div>
                    </div>

                    {canManage ? (
                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => startEdit(doctor)}
                          disabled={isPending}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleActive(doctor)}
                          disabled={isPending}
                        >
                          {doctor.is_active ? "Deactivate" : "Activate"}
                        </Button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
