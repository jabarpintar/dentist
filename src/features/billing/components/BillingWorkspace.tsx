"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MessageCircle, Plus, Printer, Trash2 } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import {
  createInvoiceAction,
  markInvoicePaidAction,
  voidInvoiceAction,
} from "@/features/billing/actions/billing-actions";
import type { ClinicBillingData, InvoiceListItem } from "@/features/billing/queries/billing-queries";
import {
  INVOICE_STATUS_LABELS,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  type InvoiceItem,
  type PaymentMethod,
} from "@/features/billing/schemas/billing-schemas";
import { formatCurrencyAmount, formatDateTimeInTimezone } from "@/lib/utils/date";
import { buildWhatsAppReceiptAndReviewUrl } from "@/lib/utils/whatsapp";

interface BillingWorkspaceProps {
  data: ClinicBillingData;
  clinicName: string;
  clinicTimezone: string;
  canManage: boolean;
}

export function BillingWorkspace({
  data,
  clinicName,
  clinicTimezone,
  canManage,
}: BillingWorkspaceProps) {
  const router = useRouter();
  const [patientId, setPatientId] = React.useState(data.patients[0]?.id ?? "");
  const [items, setItems] = React.useState<InvoiceItem[]>(() => {
    const firstService = data.services[0];
    return [
      {
        description: firstService?.name ?? "Konsultasi & Pemeriksaan Gigi",
        qty: 1,
        unit_price: firstService?.display_price_amount ?? 150000,
      },
    ];
  });
  const [discountAmount, setDiscountAmount] = React.useState(0);
  const [markAsPaid, setMarkAsPaid] = React.useState(true);
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>("qris");
  const [notes, setNotes] = React.useState("");
  const [printableInvoice, setPrintableInvoice] = React.useState<InvoiceListItem | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const subtotal = items.reduce((sum, item) => sum + item.qty * item.unit_price, 0);
  const total = Math.max(0, subtotal - Math.min(discountAmount, subtotal));

  function handleAddServicePreset(serviceId: string) {
    const service = data.services.find((s) => s.id === serviceId);
    if (!service) {
      return;
    }
    setItems((prev) => [
      ...prev,
      {
        description: service.name,
        qty: 1,
        unit_price: service.display_price_amount ?? 0,
      },
    ]);
  }

  function handleCreateInvoice(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!patientId) {
      return;
    }
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await createInvoiceAction({
        patient_id: patientId,
        items,
        discount_amount: discountAmount,
        currency: "IDR",
        mark_as_paid: markAsPaid,
        payment_method: markAsPaid ? paymentMethod : undefined,
        notes,
      });

      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }

      setDiscountAmount(0);
      setNotes("");
      setStatusMessage(`Kuitansi ${result.data.invoice_number} berhasil dibuat.`);
      router.refresh();
    });
  }

  function handleMarkPaid(id: string, method: PaymentMethod) {
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await markInvoicePaidAction({ id, payment_method: method });
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }
      setStatusMessage("Status kuitansi diperbarui menjadi Lunas.");
      router.refresh();
    });
  }

  function handleVoid(id: string) {
    setErrorMessage(null);
    setStatusMessage(null);

    startTransition(async () => {
      const result = await voidInvoiceAction({ id });
      if (!result.ok) {
        setErrorMessage(result.message);
        return;
      }
      setStatusMessage("Kuitansi dibatalkan.");
      router.refresh();
    });
  }

  function handlePrintReceipt(invoice: InvoiceListItem) {
    setPrintableInvoice(invoice);
    setTimeout(() => {
      window.print();
    }, 150);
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

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Pembayaran Lunas</CardDescription>
            <CardTitle className="text-2xl">
              {formatCurrencyAmount(data.summary.paidTotal, "IDR")}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {data.summary.paidCount} kuitansi lunas
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Tagihan Belum Lunas</CardDescription>
            <CardTitle className="text-2xl">
              {formatCurrencyAmount(data.summary.unpaidTotal, "IDR")}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {data.summary.unpaidCount} tagihan tertunda
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Google Review Booster</CardDescription>
            <CardTitle className="text-lg">
              {data.googleReviewUrl ? "Aktif di Kuitansi WA" : "Belum Diatur"}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {data.googleReviewUrl
              ? "Tautan ulasan Google Maps otomatis disertakan saat kirim kuitansi WA."
              : "Atur tautan Google Review di Pengaturan Klinik untuk menaikkan rating Maps."}
          </CardContent>
        </Card>
      </div>

      {printableInvoice ? (
        <Card className="border-primary">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>{clinicName} — Kuitansi Pembayaran</CardTitle>
              <CardDescription>
                {printableInvoice.invoice_number} ·{" "}
                {formatDateTimeInTimezone(printableInvoice.created_at, clinicTimezone)}
              </CardDescription>
            </div>
            <div className="flex gap-2 print:hidden">
              <Button type="button" size="sm" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                <span>Cetak / PDF</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPrintableInvoice(null)}
              >
                Tutup
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>
              Pasien: <strong>{printableInvoice.patient_name}</strong> ({printableInvoice.patient_phone})
            </p>
            <div className="divide-y divide-border rounded-md border border-border">
              {printableInvoice.items.map((item, idx) => (
                <div key={`${item.description}-${idx}`} className="flex justify-between px-3 py-2">
                  <span>
                    {item.description} × {item.qty}
                  </span>
                  <span className="font-mono">
                    {formatCurrencyAmount(item.qty * item.unit_price, printableInvoice.currency)}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex flex-col items-end gap-1 text-sm">
              <span>
                Subtotal:{" "}
                <strong>
                  {formatCurrencyAmount(printableInvoice.subtotal_amount, printableInvoice.currency)}
                </strong>
              </span>
              {printableInvoice.discount_amount > 0 ? (
                <span>
                  Diskon: -
                  {formatCurrencyAmount(printableInvoice.discount_amount, printableInvoice.currency)}
                </span>
              ) : null}
              <span className="text-base font-semibold">
                Total: {formatCurrencyAmount(printableInvoice.total_amount, printableInvoice.currency)}
              </span>
              <span className="text-xs text-muted-foreground">
                Status: {INVOICE_STATUS_LABELS[printableInvoice.status]}
                {printableInvoice.payment_method
                  ? ` (${PAYMENT_METHOD_LABELS[printableInvoice.payment_method]})`
                  : ""}
              </span>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {canManage && data.patients.length > 0 ? (
        <Card className="print:hidden">
          <CardHeader>
            <CardTitle className="text-base">Buat Kuitansi / Tagihan Baru</CardTitle>
            <CardDescription>
              Pilih pasien dan rincian tindakan perawatan untuk menerbitkan kuitansi digital.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleCreateInvoice}>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label htmlFor="bill-patient" className="text-sm font-medium">
                    Pasien
                  </label>
                  <select
                    id="bill-patient"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={patientId}
                    onChange={(event) => setPatientId(event.target.value)}
                  >
                    {data.patients.map((patient) => (
                      <option key={patient.id} value={patient.id}>
                        {patient.full_name} ({patient.phone})
                      </option>
                    ))}
                  </select>
                </div>

                {data.services.length > 0 ? (
                  <div className="space-y-2">
                    <label htmlFor="bill-preset" className="text-sm font-medium">
                      Tambah Cepat dari Daftar Layanan
                    </label>
                    <select
                      id="bill-preset"
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      defaultValue=""
                      onChange={(event) => {
                        if (event.target.value) {
                          handleAddServicePreset(event.target.value);
                          event.target.value = "";
                        }
                      }}
                    >
                      <option value="">+ Pilih layanan untuk ditambahkan...</option>
                      {data.services.map((service) => (
                        <option key={service.id} value={service.id}>
                          {service.name}
                          {service.display_price_amount !== null
                            ? ` (${formatCurrencyAmount(service.display_price_amount, service.display_price_currency)})`
                            : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Rincian Tindakan / Item</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setItems((prev) => [...prev, { description: "", qty: 1, unit_price: 0 }])
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Tambah Baris</span>
                  </Button>
                </div>

                {items.map((item, idx) => (
                  <div key={idx} className="grid gap-2 sm:grid-cols-12">
                    <Input
                      className="sm:col-span-6"
                      placeholder="Nama tindakan / obat"
                      value={item.description}
                      onChange={(event) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, description: event.target.value } : row
                          )
                        )
                      }
                      required
                    />
                    <Input
                      className="sm:col-span-2"
                      type="number"
                      min={1}
                      value={item.qty}
                      onChange={(event) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, qty: Number(event.target.value) || 1 } : row
                          )
                        )
                      }
                      required
                    />
                    <Input
                      className="sm:col-span-3"
                      type="number"
                      min={0}
                      value={item.unit_price}
                      onChange={(event) =>
                        setItems((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, unit_price: Number(event.target.value) || 0 }
                              : row
                          )
                        )
                      }
                      required
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="sm:col-span-1"
                      disabled={items.length <= 1}
                      onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="Hapus baris"
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                ))}
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <label htmlFor="bill-discount" className="text-sm font-medium">
                    Diskon (IDR)
                  </label>
                  <Input
                    id="bill-discount"
                    type="number"
                    min={0}
                    value={discountAmount}
                    onChange={(event) => setDiscountAmount(Number(event.target.value) || 0)}
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="bill-method" className="text-sm font-medium">
                    Metode Pembayaran
                  </label>
                  <select
                    id="bill-method"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={paymentMethod}
                    onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}
                    disabled={!markAsPaid}
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {PAYMENT_METHOD_LABELS[method]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end pb-2">
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-input accent-primary"
                      checked={markAsPaid}
                      onChange={(event) => setMarkAsPaid(event.target.checked)}
                    />
                    <span>Langsung tandai Lunas</span>
                  </label>
                </div>
              </div>

              <Input
                placeholder="Catatan tambahan kuitansi (opsional)"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </CardContent>
            <CardFooter className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
              <div className="text-sm">
                Total Tagihan:{" "}
                <strong className="text-base">{formatCurrencyAmount(total, "IDR")}</strong>
              </div>
              <Button type="submit" size="sm" disabled={isPending}>
                {isPending ? "Menyimpan..." : "Terbitkan Kuitansi"}
              </Button>
            </CardFooter>
          </form>
        </Card>
      ) : null}

      <Card className="print:hidden">
        <CardHeader>
          <CardTitle className="text-base">Riwayat Kuitansi ({data.invoices.length})</CardTitle>
          <CardDescription>
            Cetak kuitansi PDF atau kirim langsung ke WhatsApp pasien beserta tautan Google Review.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.invoices.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada kuitansi yang diterbitkan.</p>
          ) : (
            <div className="divide-y divide-border">
              {data.invoices.map((invoice) => {
                const formattedTotal = formatCurrencyAmount(invoice.total_amount, invoice.currency) ?? "";
                const waUrl = buildWhatsAppReceiptAndReviewUrl({
                  patientPhone: invoice.patient_phone,
                  patientName: invoice.patient_name,
                  clinicName,
                  invoiceNumber: invoice.invoice_number,
                  formattedTotal,
                  statusLabel: INVOICE_STATUS_LABELS[invoice.status],
                  itemsSummary: invoice.items.map(
                    (item) =>
                      `${item.description} (${item.qty}x ${formatCurrencyAmount(item.unit_price, invoice.currency)})`
                  ),
                  googleReviewUrl: data.googleReviewUrl,
                });

                return (
                  <div
                    key={invoice.id}
                    className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold text-foreground">
                          {invoice.invoice_number}
                        </span>
                        <Badge variant={invoice.status === "paid" ? "default" : "secondary"}>
                          {INVOICE_STATUS_LABELS[invoice.status]}
                        </Badge>
                        {invoice.payment_method ? (
                          <Badge variant="outline">
                            {PAYMENT_METHOD_LABELS[invoice.payment_method]}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-foreground">
                        <strong>{invoice.patient_name}</strong> · {formattedTotal}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDateTimeInTimezone(invoice.created_at, clinicTimezone)} ·{" "}
                        {invoice.items.map((item) => item.description).join(", ")}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handlePrintReceipt(invoice)}
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>Cetak</span>
                      </Button>

                      {waUrl && invoice.status !== "void" ? (
                        <Button asChild variant="outline" size="sm">
                          <a href={waUrl} target="_blank" rel="noopener noreferrer">
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>Kirim WA</span>
                          </a>
                        </Button>
                      ) : null}

                      {canManage && invoice.status === "unpaid" ? (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            disabled={isPending}
                            onClick={() => handleMarkPaid(invoice.id, "qris")}
                          >
                            Lunas (QRIS)
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-destructive"
                            disabled={isPending}
                            onClick={() => handleVoid(invoice.id)}
                          >
                            Batalkan
                          </Button>
                        </>
                      ) : null}
                    </div>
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
