import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface ServiceListItem {
  id: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  display_price_amount: number | null;
  display_price_currency: string;
  is_active: boolean;
  assigned_doctors_count: number;
}

export async function listClinicServices(clinicId: string): Promise<ServiceListItem[]> {
  const supabase = await createSupabaseServerClient();

  const [servicesRes, pairingsRes] = await Promise.all([
    supabase
      .from("services")
      .select(
        "id, name, description, duration_minutes, display_price_amount, display_price_currency, is_active"
      )
      .eq("clinic_id", clinicId)
      .order("is_active", { ascending: false })
      .order("name", { ascending: true }),
    supabase
      .from("doctor_services")
      .select("service_id")
      .eq("clinic_id", clinicId),
  ]);

  if (servicesRes.error || !servicesRes.data) {
    return [];
  }

  const countByService = new Map<string, number>();
  for (const row of pairingsRes.data ?? []) {
    countByService.set(row.service_id, (countByService.get(row.service_id) ?? 0) + 1);
  }

  return servicesRes.data.map((service) => ({
    ...service,
    assigned_doctors_count: countByService.get(service.id) ?? 0,
  }));
}
