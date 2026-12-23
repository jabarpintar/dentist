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
import { createClinicAction } from "@/features/clinics/actions/clinic-actions";
import {
  COMMON_TIMEZONES,
  createClinicSchema,
  type CreateClinicInput,
} from "@/features/clinics/schemas/clinic-schemas";
import { slugifyClinicName } from "@/lib/utils/slugify";

const ONBOARDING_FIELDS = new Set<keyof CreateClinicInput>([
  "name",
  "slug",
  "timezone",
  "phone",
  "email",
  "address",
]);

export function OnboardingForm() {
  const router = useRouter();
  const [formError, setFormError] = React.useState<string | null>(null);
  const [slugEdited, setSlugEdited] = React.useState(false);
  const [isPending, startTransition] = React.useTransition();

  const form = useForm<CreateClinicInput>({
    resolver: zodResolver(createClinicSchema),
    defaultValues: {
      name: "",
      slug: "",
      timezone: "Asia/Jakarta",
      phone: "",
      email: "",
      address: "",
    },
  });

  const slugValue = form.watch("slug");

  function onSubmit(values: CreateClinicInput) {
    setFormError(null);
    startTransition(async () => {
      const result = await createClinicAction(values);
      if (!result.ok) {
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            const firstMessage = messages[0];
            if (firstMessage && ONBOARDING_FIELDS.has(field as keyof CreateClinicInput)) {
              form.setError(field as keyof CreateClinicInput, { message: firstMessage });
            }
          }
        }
        setFormError(result.message);
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    });
  }

  return (
    <Card className="w-full max-w-lg">
      <CardHeader>
        <CardTitle>Set up your clinic</CardTitle>
        <CardDescription>
          Create your isolated clinic workspace and reserve your public booking URL.
        </CardDescription>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <CardContent className="space-y-4">
            {formError ? (
              <Alert variant="destructive">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            ) : null}

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Clinic name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Smile Dental Studio"
                      {...field}
                      onChange={(event) => {
                        field.onChange(event);
                        if (!slugEdited) {
                          form.setValue("slug", slugifyClinicName(event.target.value), {
                            shouldValidate: form.formState.isSubmitted,
                          });
                        }
                      }}
                    />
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
                      onChange={(event) => {
                        setSlugEdited(true);
                        field.onChange(event.target.value.toLowerCase());
                      }}
                    />
                  </FormControl>
                  <FormDescription>
                    Booking page URL: <span className="font-medium">/{slugValue || "your-clinic"}</span>
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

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
                      {COMMON_TIMEZONES.map((tz) => (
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
          </CardContent>
          <CardFooter>
            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Creating workspace..." : "Create clinic workspace"}
            </Button>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}
