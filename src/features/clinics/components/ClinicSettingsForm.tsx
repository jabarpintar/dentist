"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { updateClinicSettingsAction } from "@/features/clinics/actions/clinic-actions";
import type { ClinicSettingsRecord } from "@/features/clinics/queries/clinic-queries";
import {
  BUFFER_MINUTE_OPTIONS,
  COMMON_TIMEZONES,
  SLOT_INTERVAL_OPTIONS,
  updateClinicSettingsSchema,
  type UpdateClinicSettingsInput,
} from "@/features/clinics/schemas/clinic-schemas";

const SETTINGS_FIELDS = new Set<keyof UpdateClinicSettingsInput>([
  "name",
  "slug",
  "timezone",
  "phone",
  "email",
  "address",
  "description",
  "google_review_url",
  "slot_interval_minutes",
  "buffer_minutes",
  "min_booking_notice_minutes",
  "max_booking_advance_days",
  "doctor_can_manage_own_overrides",
]);

interface ClinicSettingsFormProps {
  clinic: ClinicSettingsRecord;
}

export function ClinicSettingsForm({ clinic }: ClinicSettingsFormProps) {
  const router = useRouter();
  const [formError, setFormError] = React.useState<string | null>(null);
  const [savedMessage, setSavedMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const timezoneOptions = React.useMemo(() => {
    const options = new Set<string>(COMMON_TIMEZONES);
    options.add(clinic.timezone);
    return Array.from(options);
  }, [clinic.timezone]);

  const form = useForm<UpdateClinicSettingsInput>({
    resolver: zodResolver(updateClinicSettingsSchema),
    defaultValues: {
      name: clinic.name,
      slug: clinic.slug,
      timezone: clinic.timezone,
      phone: clinic.phone ?? "",
      email: clinic.email ?? "",
      address: clinic.address ?? "",
      description: clinic.description ?? "",
      google_review_url: clinic.google_review_url ?? "",
      slot_interval_minutes: clinic.slot_interval_minutes,
      buffer_minutes: clinic.buffer_minutes,
      min_booking_notice_minutes: clinic.min_booking_notice_minutes,
      max_booking_advance_days: clinic.max_booking_advance_days,
      doctor_can_manage_own_overrides: clinic.doctor_can_manage_own_overrides,
    },
  });

  const slugValue = form.watch("slug");

  function onSubmit(values: UpdateClinicSettingsInput) {
    setFormError(null);
    setSavedMessage(null);

    startTransition(async () => {
      const result = await updateClinicSettingsAction(values);
      if (!result.ok) {
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            const firstMessage = messages[0];
            if (firstMessage && SETTINGS_FIELDS.has(field as keyof UpdateClinicSettingsInput)) {
              form.setError(field as keyof UpdateClinicSettingsInput, { message: firstMessage });
            }
          }
        }
        setFormError(result.message);
        return;
      }

      setSavedMessage("Clinic settings saved.");
      router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Clinic Profile &amp; Booking Rules</CardTitle>
        <CardDescription>
          Manage the public clinic profile and scheduling defaults used on your booking page.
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

            {savedMessage ? (
              <Alert>
                <AlertDescription>{savedMessage}</AlertDescription>
              </Alert>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Clinic name</FormLabel>
                    <FormControl>
                      <Input placeholder="Smile Dental Studio" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="slug"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Public booking slug</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="smile-dental"
                        {...field}
                        onChange={(event) => field.onChange(event.target.value.toLowerCase())}
                      />
                    </FormControl>
                    <FormDescription>
                      Public URL: <span className="font-medium">/{slugValue || clinic.slug}</span>
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="timezone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Timezone</FormLabel>
                  <FormControl>
                    <select
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      {...field}
                    >
                      {timezoneOptions.map((tz) => (
                        <option key={tz} value={tz}>
                          {tz}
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
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Clinic description (optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={3}
                      placeholder="Short overview shown to patients on your booking page."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Separator />

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone (optional)</FormLabel>
                    <FormControl>
                      <Input type="tel" autoComplete="tel" placeholder="+62812..." {...field} />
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
                    <FormLabel>Clinic email (optional)</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="hello@clinic.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Address (optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Street address, city" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="google_review_url"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tautan Google Review (opsional)</FormLabel>
                  <FormControl>
                    <Input
                      type="url"
                      placeholder="https://g.page/r/.../review"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Otomatis disertakan saat mengirim kuitansi digital ke WhatsApp pasien.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Separator />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <FormField
                control={form.control}
                name="slot_interval_minutes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Slot interval (min)</FormLabel>
                    <FormControl>
                      <select
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        value={String(field.value)}
                        onChange={(event) => field.onChange(Number(event.target.value))}
                      >
                        {SLOT_INTERVAL_OPTIONS.map((minutes) => (
                          <option key={minutes} value={minutes}>
                            {minutes} min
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
                name="buffer_minutes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sterilization buffer</FormLabel>
                    <FormControl>
                      <select
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        value={String(field.value)}
                        onChange={(event) => field.onChange(Number(event.target.value))}
                      >
                        {BUFFER_MINUTE_OPTIONS.map((minutes) => (
                          <option key={minutes} value={minutes}>
                            {minutes === 0 ? "None (0 min)" : `${minutes} min`}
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
                name="min_booking_notice_minutes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Min booking notice (min)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={0}
                        max={10080}
                        value={field.value}
                        onChange={(event) => field.onChange(event.target.valueAsNumber)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="max_booking_advance_days"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Max advance window (days)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={1}
                        max={365}
                        value={field.value}
                        onChange={(event) => field.onChange(event.target.valueAsNumber)}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="doctor_can_manage_own_overrides"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start gap-3 space-y-0 rounded-md border border-border p-4">
                  <FormControl>
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 rounded border-input accent-primary"
                      checked={field.value}
                      onChange={(event) => field.onChange(event.target.checked)}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Allow doctors to manage their own schedule overrides</FormLabel>
                    <FormDescription>
                      When enabled, doctors linked to a staff account can add days off or custom
                      hours for themselves.
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />
          </CardContent>
          <CardFooter className="justify-end">
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : "Save settings"}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}
