"use client";

import Link from "next/link";
import { Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ClinicReportsData, ReportRangeDays } from "@/features/reports/queries/reports-queries";

interface ClinicReportsViewProps {
  clinicSlug: string;
  data: ClinicReportsData;
}

const RANGE_OPTIONS: ReadonlyArray<{ days: ReportRangeDays; label: string }> = [
  { days: 30, label: "30 Hari Terakhir" },
  { days: 90, label: "90 Hari Terakhir" },
  { days: 365, label: "1 Tahun Terakhir" },
];

function formatIdr(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function escapeCsvCell(raw: string | number): string {
  const str = String(raw);
  // Mitigate spreadsheet formula injection when opened in Excel/Sheets.
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function downloadCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ];
  const blob = new Blob([`\uFEFF${lines.join("\r\n")}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function ClinicReportsView({ clinicSlug, data }: ClinicReportsViewProps) {
  const maxRevenue = Math.max(...data.monthlyTrend.map((m) => m.paidRevenue), 1);
  const maxAppointments = Math.max(...data.monthlyTrend.map((m) => m.appointments), 1);

  function handleExportAppointments() {
    downloadCsv(
      `laporan-janji-temu-${clinicSlug}-${data.rangeDays}hari.csv`,
      ["ID", "Waktu Mulai", "Pasien", "Telepon", "Dokter", "Layanan", "Status", "Sumber"],
      data.appointmentRows.map((row) => [
        row.id,
        row.startsAt,
        row.patientName,
        row.patientPhone,
        row.doctorName,
        row.serviceName,
        row.status,
        row.source,
      ])
    );
  }

  function handleExportInvoices() {
    downloadCsv(
      `laporan-pendapatan-${clinicSlug}-${data.rangeDays}hari.csv`,
      [
        "No Kuitansi",
        "Tanggal Dibuat",
        "Pasien",
        "Telepon",
        "Subtotal",
        "Diskon",
        "Total",
        "Mata Uang",
        "Status",
        "Metode Bayar",
        "Waktu Lunas",
      ],
      data.invoiceRows.map((row) => [
        row.invoiceNumber,
        row.createdAt,
        row.patientName,
        row.patientPhone,
        row.subtotalAmount,
        row.discountAmount,
        row.totalAmount,
        row.currency,
        row.status,
        row.paymentMethod,
        row.paidAt,
      ])
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {RANGE_OPTIONS.map((option) => (
            <Button
              key={option.days}
              asChild
              size="sm"
              variant={data.rangeDays === option.days ? "default" : "outline"}
            >
              <Link href={`/dashboard/reports?days=${option.days}`}>{option.label}</Link>
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportAppointments}
            disabled={data.appointmentRows.length === 0}
          >
            <Download className="h-4 w-4" />
            <span>Ekspor CSV Janji Temu</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportInvoices}
            disabled={data.invoiceRows.length === 0}
          >
            <Download className="h-4 w-4" />
            <span>Ekspor CSV Pendapatan</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Pendapatan Lunas</CardDescription>
            <CardTitle className="text-2xl">{formatIdr(data.kpis.paidRevenue)}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {data.kpis.paidInvoicesCount} kuitansi lunas · Belum lunas:{" "}
            {formatIdr(data.kpis.unpaidRevenue)} ({data.kpis.unpaidInvoicesCount})
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Janji Temu</CardDescription>
            <CardTitle className="text-2xl">{data.kpis.totalAppointments}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Selesai: {data.kpis.completedCount} ({data.kpis.completionRate}%)
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>No-Show &amp; Pembatalan</CardDescription>
            <CardTitle className="text-2xl">{data.kpis.noShowRate}%</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            No-show: {data.kpis.noShowCount} · Dibatalkan: {data.kpis.cancelledCount}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Sumber Booking Online</CardDescription>
            <CardTitle className="text-2xl">{data.kpis.onlineSharePct}%</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Online: {data.kpis.onlineBookingCount} · Walk-in/Admin: {data.kpis.walkInBookingCount}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tren Bulanan Pendapatan &amp; Kunjungan</CardTitle>
          <CardDescription>
            Ringkasan performa bulanan selama {data.rangeDays} hari terakhir.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.monthlyTrend.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada data janji temu atau kuitansi pada rentang waktu ini.
            </p>
          ) : (
            <div className="space-y-4">
              {data.monthlyTrend.map((month) => {
                const revenuePct = Math.round((month.paidRevenue / maxRevenue) * 100);
                const apptPct = Math.round((month.appointments / maxAppointments) * 100);

                return (
                  <div key={month.monthKey} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-foreground">{month.label}</span>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                        <span>
                          Kunjungan: <strong className="text-foreground">{month.appointments}</strong>{" "}
                          ({month.completed} selesai)
                        </span>
                        <span>
                          Pendapatan:{" "}
                          <strong className="text-foreground">{formatIdr(month.paidRevenue)}</strong>
                        </span>
                      </div>
                    </div>
                    <div className="grid gap-1.5 sm:grid-cols-2">
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all"
                          style={{ width: `${Math.max(apptPct, month.appointments > 0 ? 4 : 0)}%` }}
                        />
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-emerald-500 transition-all"
                          style={{ width: `${Math.max(revenuePct, month.paidRevenue > 0 ? 4 : 0)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
              <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                  Volume Kunjungan
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                  Pendapatan Lunas
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Performa Dokter</CardTitle>
            <CardDescription>Utilisasi dan tingkat penyelesaian kunjungan per dokter.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.doctorStats.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada data kunjungan dokter.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">Dokter</th>
                      <th className="py-2 px-2 text-right font-medium">Total</th>
                      <th className="py-2 px-2 text-right font-medium">Selesai</th>
                      <th className="py-2 px-2 text-right font-medium">No-Show</th>
                      <th className="py-2 pl-2 text-right font-medium">Hadir</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.doctorStats.map((doc) => (
                      <tr key={doc.doctorId} className="border-b border-border/60 last:border-0">
                        <td className="py-2.5 pr-3 font-medium text-foreground">{doc.doctorName}</td>
                        <td className="py-2.5 px-2 text-right">{doc.total}</td>
                        <td className="py-2.5 px-2 text-right">{doc.completed}</td>
                        <td className="py-2.5 px-2 text-right">{doc.noShow}</td>
                        <td className="py-2.5 pl-2 text-right">
                          <Badge variant="secondary">{doc.completionRate}%</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Layanan Terpopuler</CardTitle>
            <CardDescription>10 tindakan gigi yang paling sering dipesan pasien.</CardDescription>
          </CardHeader>
          <CardContent>
            {data.serviceStats.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada data layanan pada periode ini.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-xs text-muted-foreground">
                      <th className="py-2 pr-3 font-medium">Layanan</th>
                      <th className="py-2 px-2 text-right font-medium">Dipesan</th>
                      <th className="py-2 pl-2 text-right font-medium">Selesai</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.serviceStats.map((svc) => (
                      <tr key={svc.serviceId} className="border-b border-border/60 last:border-0">
                        <td className="py-2.5 pr-3 font-medium text-foreground">{svc.serviceName}</td>
                        <td className="py-2.5 px-2 text-right">{svc.total}</td>
                        <td className="py-2.5 pl-2 text-right">{svc.completed}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
