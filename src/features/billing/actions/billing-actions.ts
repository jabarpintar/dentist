"use server";

import { revalidatePath } from "next/cache";
import { requireActionClinicContext } from "@/lib/auth/action-guard";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fail, mapPostgresError, type ActionResult } from "@/types/action";
import {
  createInvoiceSchema,
  markInvoicePaidSchema,
  voidInvoiceSchema,
  type CreateInvoiceInput,
  type MarkInvoicePaidInput,
  type VoidInvoiceInput,
} from "@/features/billing/schemas/billing-schemas";

function generateInvoiceNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = crypto.randomUUID().slice(0, 4).toUpperCase();
  return `INV-${datePart}-${suffix}`;
}

export async function createInvoiceAction(
  input: CreateInvoiceInput
): Promise<ActionResult<{ id: string; invoice_number: string }>> {
  const parsed = createInvoiceSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Periksa kembali item tindakan dan nominal kuitansi.",
      parsed.error.flatten().fieldErrors
    );
  }

  const guard = await requireActionClinicContext(
    ["clinic_admin", "receptionist"],
    "Hanya Admin Klinik atau Resepsionis yang dapat membuat kuitansi."
  );
  if (!guard.ok) {
    return guard;
  }
  const { context } = guard;

  const subtotal = parsed.data.items.reduce((sum, item) => sum + item.qty * item.unit_price, 0);
  const discount = Math.min(parsed.data.discount_amount, subtotal);
  const total = Math.max(0, subtotal - discount);
  const invoiceNumber = generateInvoiceNumber();

  const supabase = await createSupabaseServerClient();
  const { data: created, error } = await supabase
    .from("invoices")
    .insert({
      clinic_id: context.clinicId,
      patient_id: parsed.data.patient_id,
      invoice_number: invoiceNumber,
      items: parsed.data.items,
      subtotal_amount: subtotal,
      discount_amount: discount,
      total_amount: total,
      currency: parsed.data.currency,
      status: parsed.data.mark_as_paid ? "paid" : "unpaid",
      payment_method: parsed.data.mark_as_paid ? (parsed.data.payment_method ?? "cash") : null,
      paid_at: parsed.data.mark_as_paid ? new Date().toISOString() : null,
      notes: parsed.data.notes || null,
      created_by_user_id: context.user.id,
    })
    .select("id, invoice_number")
    .single();

  if (error || !created) {
    return mapPostgresError(error ?? {});
  }

  revalidatePath("/dashboard/billing");
  return { ok: true, data: created };
}

export async function markInvoicePaidAction(
  input: MarkInvoicePaidInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = markInvoicePaidSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Metode pembayaran tidak valid.");
  }

  const guard = await requireActionClinicContext(
    ["clinic_admin", "receptionist"],
    "Hanya Admin Klinik atau Resepsionis yang dapat menandai pembayaran."
  );
  if (!guard.ok) {
    return guard;
  }
  const { context } = guard;

  const supabase = await createSupabaseServerClient();
  const { data: updated, error } = await supabase
    .from("invoices")
    .update({
      status: "paid",
      payment_method: parsed.data.payment_method,
      paid_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.id)
    .eq("clinic_id", context.clinicId)
    .select("id")
    .maybeSingle();

  if (error) {
    return mapPostgresError(error);
  }
  if (!updated) {
    return fail("NOT_FOUND", "Kuitansi tidak ditemukan.");
  }

  revalidatePath("/dashboard/billing");
  return { ok: true, data: { id: updated.id } };
}

export async function voidInvoiceAction(
  input: VoidInvoiceInput
): Promise<ActionResult<{ id: string }>> {
  const parsed = voidInvoiceSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "ID kuitansi tidak valid.");
  }

  const guard = await requireActionClinicContext(
    ["clinic_admin", "receptionist"],
    "Hanya Admin Klinik atau Resepsionis yang dapat membatalkan kuitansi."
  );
  if (!guard.ok) {
    return guard;
  }
  const { context } = guard;

  const supabase = await createSupabaseServerClient();
  const { data: updated, error } = await supabase
    .from("invoices")
    .update({ status: "void" })
    .eq("id", parsed.data.id)
    .eq("clinic_id", context.clinicId)
    .select("id")
    .maybeSingle();

  if (error) {
    return mapPostgresError(error);
  }
  if (!updated) {
    return fail("NOT_FOUND", "Kuitansi tidak ditemukan.");
  }

  revalidatePath("/dashboard/billing");
  return { ok: true, data: { id: updated.id } };
}
