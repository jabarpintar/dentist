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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  createPatientAction,
  updatePatientAction,
} from "@/features/patients/actions/patient-actions";
import type { PatientListItem } from "@/features/patients/queries/patient-queries";
import {
  patientFormSchema,
  type PatientFormInput,
} from "@/features/patients/schemas/patient-schemas";
import { formatDateTimeInTimezone } from "@/lib/utils/date";

interface PatientsManagerProps {
  patients: PatientListItem[];
  clinicTimezone: string;
  canManage: boolean;
  canViewEmr: boolean;
}

const PATIENT_FIELDS = new Set<keyof PatientFormInput>(["full_name", "phone", "email"]);

const EMPTY_VALUES: PatientFormInput = {
  full_name: "",
  phone: "",
  email: "",
};

export function PatientsManager({
  patients,
  clinicTimezone,
  canManage,
  canViewEmr,
}: PatientsManagerProps) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [editingPatient, setEditingPatient] = React.useState<PatientListItem | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const form = useForm<PatientFormInput>({
    resolver: zodResolver(patientFormSchema),
    defaultValues: EMPTY_VALUES,
  });

  const filteredPatients = React.useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) {
      return patients;
    }
    return patients.filter(
      (patient) =>
        patient.full_name.toLowerCase().includes(query) ||
        patient.phone.toLowerCase().includes(query) ||
        (patient.email?.toLowerCase().includes(query) ?? false)
    );
  }, [patients, search]);

  function startEdit(patient: PatientListItem) {
    setErrorMessage(null);
    setStatusMessage(null);
    setEditingPatient(patient);
    form.reset({
      full_name: patient.full_name,
      phone: patient.phone,
      email: patient.email ?? "",
    });
  }

  function resetForm() {
    setEditingPatient(null);
    setErrorMessage(null);
    form.reset(EMPTY_VALUES);
  }

  function onSubmit(values: PatientFormInput) {
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = editingPatient
        ? await updatePatientAction({ ...values, id: editingPatient.id })
        : await createPatientAction(values);

      if (!result.ok) {
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            const firstMessage = messages[0];
            if (firstMessage && PATIENT_FIELDS.has(field as keyof PatientFormInput)) {
              form.setError(field as keyof PatientFormInput, { message: firstMessage });
            }
          }
        }
        setErrorMessage(result.message);
        return;
      }

      setStatusMessage(editingPatient ? "Patient contact updated." : "Patient added.");
      resetForm();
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

      {canManage ? (
        <Card>
          <CardHeader>
            <CardTitle>
              {editingPatient ? `Edit ${editingPatient.full_name}` : "Add Patient Contact"}
            </CardTitle>
            <CardDescription>
              Store basic booking contact details scoped to your clinic (no clinical/EMR records).
            </CardDescription>
          </CardHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
              <CardContent className="grid gap-4 sm:grid-cols-3">
                <FormField
                  control={form.control}
                  name="full_name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full name</FormLabel>
                      <FormControl>
                        <Input placeholder="Patient full name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="phone"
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
                  name="email"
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
              </CardContent>
              <CardFooter className="justify-end gap-2">
                {editingPatient ? (
                  <Button type="button" variant="outline" onClick={resetForm} disabled={isPending}>
                    Cancel edit
                  </Button>
                ) : null}
                <Button type="submit" disabled={isPending}>
                  {isPending
                    ? "Saving..."
                    : editingPatient
                      ? "Update patient"
                      : "Add patient"}
                </Button>
              </CardFooter>
            </form>
          </Form>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Patient Directory ({filteredPatients.length})</CardTitle>
            <CardDescription>
              Basic patient contact records and appointment counts within this clinic.
            </CardDescription>
          </div>
          <Input
            type="search"
            placeholder="Search name, phone, or email..."
            className="h-9 sm:w-64"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </CardHeader>
        <CardContent>
          {filteredPatients.length === 0 ? (
            <p className="text-sm text-muted-foreground">No patients found.</p>
          ) : (
            <div className="divide-y divide-border">
              {filteredPatients.map((patient) => (
                <div
                  key={patient.id}
                  className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-foreground">{patient.full_name}</span>
                      <Badge variant="outline" className="text-xs">
                        {patient.appointments_count} booking
                        {patient.appointments_count === 1 ? "" : "s"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {patient.phone}
                      {patient.email ? ` · ${patient.email}` : ""}
                      {patient.last_appointment_at
                        ? ` · Latest: ${formatDateTimeInTimezone(patient.last_appointment_at, clinicTimezone)}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {canViewEmr ? (
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/dashboard/patients/${patient.id}`}>Rekam Medis</Link>
                      </Button>
                    ) : null}
                    {canManage ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => startEdit(patient)}
                        disabled={isPending}
                      >
                        Edit
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
