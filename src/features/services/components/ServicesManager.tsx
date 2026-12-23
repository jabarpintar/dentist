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
  createServiceAction,
  seedStarterServicesAction,
  toggleServiceActiveAction,
  updateServiceAction,
} from "@/features/services/actions/service-actions";
import type { ServiceListItem } from "@/features/services/queries/service-queries";
import {
  CURRENCY_OPTIONS,
  serviceFormSchema,
  type ServiceFormInput,
} from "@/features/services/schemas/service-schemas";

interface ServicesManagerProps {
  services: ServiceListItem[];
  canManage: boolean;
}

const SERVICE_FIELDS = new Set<keyof ServiceFormInput>([
  "name",
  "description",
  "duration_minutes",
  "display_price_amount",
  "display_price_currency",
]);

const EMPTY_VALUES: ServiceFormInput = {
  name: "",
  description: "",
  duration_minutes: 30,
  display_price_amount: "",
  display_price_currency: "IDR",
};

function formatDisplayPrice(amount: number | null, currency: string): string | null {
  if (amount === null) {
    return null;
  }
  try {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

export function ServicesManager({ services, canManage }: ServicesManagerProps) {
  const router = useRouter();
  const [editingService, setEditingService] = React.useState<ServiceListItem | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const form = useForm<ServiceFormInput>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: EMPTY_VALUES,
  });

  function startEdit(service: ServiceListItem) {
    setFormError(null);
    setStatusMessage(null);
    setEditingService(service);
    form.reset({
      name: service.name,
      description: service.description ?? "",
      duration_minutes: service.duration_minutes,
      display_price_amount: service.display_price_amount ?? "",
      display_price_currency: service.display_price_currency,
    });
  }

  function resetForm() {
    setEditingService(null);
    setFormError(null);
    form.reset(EMPTY_VALUES);
  }

  function onSubmit(values: ServiceFormInput) {
    setFormError(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = editingService
        ? await updateServiceAction({ ...values, id: editingService.id })
        : await createServiceAction(values);

      if (!result.ok) {
        if (result.fieldErrors) {
          for (const [field, messages] of Object.entries(result.fieldErrors)) {
            const firstMessage = messages[0];
            if (firstMessage && SERVICE_FIELDS.has(field as keyof ServiceFormInput)) {
              form.setError(field as keyof ServiceFormInput, { message: firstMessage });
            }
          }
        }
        setFormError(result.message);
        return;
      }

      setStatusMessage(editingService ? "Service updated." : "Service added.");
      resetForm();
      router.refresh();
    });
  }

  function handleToggleActive(service: ServiceListItem) {
    setFormError(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await toggleServiceActiveAction({
        id: service.id,
        is_active: !service.is_active,
      });

      if (!result.ok) {
        setFormError(result.message);
        return;
      }

      setStatusMessage(
        result.data.is_active
          ? `${service.name} activated.`
          : `${service.name} deactivated.`
      );
      router.refresh();
    });
  }

  function handleSeedStarterServices() {
    setFormError(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await seedStarterServicesAction();
      if (!result.ok) {
        setFormError(result.message);
        return;
      }

      setStatusMessage(
        result.data.addedCount > 0
          ? `Added ${result.data.addedCount} starter dental services.`
          : "Starter services are already present."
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
            <CardTitle>{editingService ? `Edit ${editingService.name}` : "Add Service"}</CardTitle>
            <CardDescription>
              Define dental services and their appointment duration. Display price is informational
              only.
            </CardDescription>
          </CardHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Service name</FormLabel>
                        <FormControl>
                          <Input placeholder="Scaling & Polishing" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="duration_minutes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Duration (minutes)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={5}
                            max={480}
                            step={5}
                            value={field.value}
                            onChange={(event) => field.onChange(event.target.valueAsNumber)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <FormField
                    control={form.control}
                    name="display_price_amount"
                    render={({ field }) => (
                      <FormItem className="sm:col-span-2">
                        <FormLabel>Display price (optional)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min={0}
                            step="any"
                            placeholder="250000"
                            value={field.value === undefined ? "" : String(field.value)}
                            onChange={(event) =>
                              field.onChange(
                                event.target.value === "" ? "" : event.target.valueAsNumber
                              )
                            }
                          />
                        </FormControl>
                        <FormDescription>
                          Shown as informational text only; no online payment is collected.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="display_price_currency"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Currency</FormLabel>
                        <FormControl>
                          <select
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                            {...field}
                          >
                            {CURRENCY_OPTIONS.map((currency) => (
                              <option key={currency} value={currency}>
                                {currency}
                              </option>
                            ))}
                          </select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          rows={2}
                          placeholder="What patients should expect during this visit."
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
              <CardFooter className="justify-end gap-2">
                {editingService ? (
                  <Button type="button" variant="outline" onClick={resetForm} disabled={isPending}>
                    Cancel edit
                  </Button>
                ) : null}
                <Button type="submit" disabled={isPending}>
                  {isPending
                    ? "Saving..."
                    : editingService
                      ? "Update service"
                      : "Add service"}
                </Button>
              </CardFooter>
            </form>
          </Form>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Clinic Services ({services.length})</CardTitle>
          <CardDescription>
            Assign services to doctors on the Doctors page so patients can book matching slots.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {services.length === 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">No services added yet.</p>
              {canManage ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSeedStarterServices}
                  disabled={isPending}
                >
                  {isPending ? "Loading..." : "Load starter dental services"}
                </Button>
              ) : null}
            </div>
          ) : (
            <div className="divide-y divide-border">
              {services.map((service) => {
                const formattedPrice = formatDisplayPrice(
                  service.display_price_amount,
                  service.display_price_currency
                );
                return (
                  <div
                    key={service.id}
                    className="flex flex-col justify-between gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-medium text-foreground">{service.name}</h3>
                        <Badge variant={service.is_active ? "default" : "secondary"}>
                          {service.is_active ? "Active" : "Inactive"}
                        </Badge>
                        <Badge variant="outline">{service.duration_minutes} min</Badge>
                        {formattedPrice ? (
                          <span className="text-sm font-medium text-muted-foreground">
                            {formattedPrice}
                          </span>
                        ) : null}
                      </div>
                      {service.description ? (
                        <p className="text-sm text-muted-foreground">{service.description}</p>
                      ) : null}
                      <p className="text-xs text-muted-foreground">
                        Assigned to {service.assigned_doctors_count} doctor
                        {service.assigned_doctors_count === 1 ? "" : "s"}
                      </p>
                    </div>

                    {canManage ? (
                      <div className="flex shrink-0 items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => startEdit(service)}
                          disabled={isPending}
                        >
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleActive(service)}
                          disabled={isPending}
                        >
                          {service.is_active ? "Deactivate" : "Activate"}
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
