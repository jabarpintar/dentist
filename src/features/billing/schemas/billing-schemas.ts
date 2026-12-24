import { z } from "zod";
import { uuidSchema } from "@/lib/validation/primitives";

export const PAYMENT_METHODS = ["cash", "qris", "transfer", "card"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Tunai",
  qris: "QRIS",
  transfer: "Transfer Bank",
  card: "Kartu Debit / Kredit",
};

export const INVOICE_STATUSES = ["unpaid", "paid", "void"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  unpaid: "Belum Lunas",
  paid: "Lunas",
  void: "Dibatalkan",
};

export const invoiceItemSchema = z.object({
  description: z.string().trim().min(2, "Nama tindakan/item wajib diisi.").max(150),
  qty: z.coerce.number().int().min(1).max(100),
  unit_price: z.coerce.number().min(0).max(9999999999),
});

export const createInvoiceSchema = z.object({
  patient_id: uuidSchema,
  items: z.array(invoiceItemSchema).min(1, "Minimal 1 item tindakan wajib ditambahkan.").max(30),
  discount_amount: z.coerce.number().min(0).max(9999999999).default(0),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/)
    .default("IDR"),
  mark_as_paid: z.boolean().default(false),
  payment_method: z.enum(PAYMENT_METHODS).optional(),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export const markInvoicePaidSchema = z.object({
  id: uuidSchema,
  payment_method: z.enum(PAYMENT_METHODS),
});

export const voidInvoiceSchema = z.object({
  id: uuidSchema,
});

export type InvoiceItem = z.infer<typeof invoiceItemSchema>;
export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;
export type MarkInvoicePaidInput = z.infer<typeof markInvoicePaidSchema>;
export type VoidInvoiceInput = z.infer<typeof voidInvoiceSchema>;
