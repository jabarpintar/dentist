import "server-only";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  invoiceItemSchema,
  type InvoiceItem,
  type InvoiceStatus,
  type PaymentMethod,
} from "@/features/billing/schemas/billing-schemas";

const invoiceItemsArraySchema = z.array(invoiceItemSchema);

export interface InvoiceListItem {
  id: string;
  invoice_number: string;
  patient_id: string;
  patient_name: string;
  patient_phone: string;
  items: InvoiceItem[];
  subtotal_amount: number;
  discount_amount: number;
  total_amount: number;
  currency: string;
  status: InvoiceStatus;
  payment_method: PaymentMethod | null;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
}

export interface ClinicBillingData {
  invoices: InvoiceListItem[];
  patients: Array<{ id: string; full_name: string; phone: string }>;
  services: Array<{
    id: string;
    name: string;
    display_price_amount: number | null;
    display_price_currency: string;
  }>;
  googleReviewUrl: string | null;
  summary: {
    paidTotal: number;
    unpaidTotal: number;
    paidCount: number;
    unpaidCount: number;
  };
}

export async function getClinicBillingData(clinicId: string): Promise<ClinicBillingData> {
  const supabase = await createSupabaseServerClient();

  const [clinicRes, invoicesRes, patientsRes, servicesRes] = await Promise.all([
    supabase
      .from("clinics")
      .select("google_review_url")
      .eq("id", clinicId)
      .maybeSingle(),
    supabase
      .from("invoices")
      .select(
        "id, invoice_number, patient_id, items, subtotal_amount, discount_amount, total_amount, currency, status, payment_method, paid_at, notes, created_at, patients!inner(full_name, phone)"
      )
      .eq("clinic_id", clinicId)
      .order("created_at", { ascending: false })
      .limit(200),
    supabase
      .from("patients")
      .select("id, full_name, phone")
      .eq("clinic_id", clinicId)
      .order("full_name", { ascending: true })
      .limit(300),
    supabase
      .from("services")
      .select("id, name, display_price_amount, display_price_currency")
      .eq("clinic_id", clinicId)
      .eq("is_active", true)
      .order("name", { ascending: true }),
  ]);

  let paidTotal = 0;
  let unpaidTotal = 0;
  let paidCount = 0;
  let unpaidCount = 0;

  const invoices: InvoiceListItem[] = (invoicesRes.data ?? []).map((row) => {
    const patient = Array.isArray(row.patients) ? row.patients[0] : row.patients;
    const parsedItems = invoiceItemsArraySchema.safeParse(row.items);

    const status = row.status as InvoiceStatus;
    const total = Number(row.total_amount);

    if (status === "paid") {
      paidTotal += total;
      paidCount += 1;
    } else if (status === "unpaid") {
      unpaidTotal += total;
      unpaidCount += 1;
    }

    return {
      id: row.id,
      invoice_number: row.invoice_number,
      patient_id: row.patient_id,
      patient_name: patient?.full_name ?? "Pasien",
      patient_phone: patient?.phone ?? "",
      items: parsedItems.success ? parsedItems.data : [],
      subtotal_amount: Number(row.subtotal_amount),
      discount_amount: Number(row.discount_amount),
      total_amount: total,
      currency: row.currency,
      status,
      payment_method: (row.payment_method as PaymentMethod | null) ?? null,
      paid_at: row.paid_at,
      notes: row.notes,
      created_at: row.created_at,
    };
  });

  return {
    invoices,
    patients: patientsRes.data ?? [],
    services: servicesRes.data ?? [],
    googleReviewUrl: clinicRes.data?.google_review_url ?? null,
    summary: {
      paidTotal,
      unpaidTotal,
      paidCount,
      unpaidCount,
    },
  };
}
