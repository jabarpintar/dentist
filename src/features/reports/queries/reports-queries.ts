import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type ReportRangeDays = 30 | 90 | 365;

export interface DoctorPerformanceStat {
  doctorId: string;
  doctorName: string;
  total: number;
  completed: number;
  noShow: number;
  cancelled: number;
  completionRate: number;
}

export interface ServicePopularityStat {
  serviceId: string;
  serviceName: string;
  total: number;
  completed: number;
}

export interface MonthlyReportBucket {
  monthKey: string;
  label: string;
  appointments: number;
  completed: number;
  paidRevenue: number;
}

export interface ReportAppointmentCsvRow {
  id: string;
  startsAt: string;
  patientName: string;
  patientPhone: string;
  doctorName: string;
  serviceName: string;
  status: string;
  source: string;
}

export interface ReportInvoiceCsvRow {
  invoiceNumber: string;
  createdAt: string;
  patientName: string;
  patientPhone: string;
  subtotalAmount: number;
  discountAmount: number;
  totalAmount: number;
  currency: string;
  status: string;
  paymentMethod: string;
  paidAt: string;
}

export interface ClinicReportsData {
  rangeDays: ReportRangeDays;
  kpis: {
    paidRevenue: number;
    unpaidRevenue: number;
    paidInvoicesCount: number;
    unpaidInvoicesCount: number;
    totalAppointments: number;
    completedCount: number;
    noShowCount: number;
    cancelledCount: number;
    completionRate: number;
    noShowRate: number;
    onlineBookingCount: number;
    walkInBookingCount: number;
    onlineSharePct: number;
  };
  doctorStats: DoctorPerformanceStat[];
  serviceStats: ServicePopularityStat[];
  monthlyTrend: MonthlyReportBucket[];
  appointmentRows: ReportAppointmentCsvRow[];
  invoiceRows: ReportInvoiceCsvRow[];
}

const MONTH_LABELS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

function formatMonthLabel(monthKey: string): string {
  const [yearPart, monthPart] = monthKey.split("-");
  const monthIdx = Number(monthPart) - 1;
  const label = MONTH_LABELS_ID[monthIdx] ?? monthPart;
  return `${label} ${yearPart}`;
}

export async function getClinicReportsData(
  clinicId: string,
  rangeDays: ReportRangeDays
): Promise<ClinicReportsData> {
  const supabase = await createSupabaseServerClient();
  const sinceDate = new Date(Date.now() - rangeDays * 24 * 60 * 60 * 1000);
  const sinceIso = sinceDate.toISOString();

  const [appointmentsRes, invoicesRes] = await Promise.all([
    supabase
      .from("appointments")
      .select(
        "id, starts_at, status, source, doctor_id, service_id, doctors!inner(display_name), services!inner(name), patients!inner(full_name, phone)"
      )
      .eq("clinic_id", clinicId)
      .gte("starts_at", sinceIso)
      .order("starts_at", { ascending: false })
      .limit(2000),
    supabase
      .from("invoices")
      .select(
        "invoice_number, created_at, subtotal_amount, discount_amount, total_amount, currency, status, payment_method, paid_at, patients!inner(full_name, phone)"
      )
      .eq("clinic_id", clinicId)
      .gte("created_at", sinceIso)
      .order("created_at", { ascending: false })
      .limit(2000),
  ]);

  const appointments = appointmentsRes.data ?? [];
  const invoices = invoicesRes.data ?? [];

  let completedCount = 0;
  let noShowCount = 0;
  let cancelledCount = 0;
  let onlineBookingCount = 0;
  let walkInBookingCount = 0;

  const doctorMap = new Map<
    string,
    { doctorName: string; total: number; completed: number; noShow: number; cancelled: number }
  >();
  const serviceMap = new Map<string, { serviceName: string; total: number; completed: number }>();
  const monthMap = new Map<
    string,
    { appointments: number; completed: number; paidRevenue: number }
  >();

  const appointmentRows: ReportAppointmentCsvRow[] = [];

  for (const row of appointments) {
    const doctor = Array.isArray(row.doctors) ? row.doctors[0] : row.doctors;
    const service = Array.isArray(row.services) ? row.services[0] : row.services;
    const patient = Array.isArray(row.patients) ? row.patients[0] : row.patients;

    const doctorName = doctor?.display_name ?? "Dokter";
    const serviceName = service?.name ?? "Layanan";
    const patientName = patient?.full_name ?? "Pasien";
    const patientPhone = patient?.phone ?? "";

    if (row.status === "completed") completedCount += 1;
    if (row.status === "no_show") noShowCount += 1;
    if (row.status === "cancelled") cancelledCount += 1;

    if (row.source === "public_booking") {
      onlineBookingCount += 1;
    } else {
      walkInBookingCount += 1;
    }

    const docEntry = doctorMap.get(row.doctor_id) ?? {
      doctorName,
      total: 0,
      completed: 0,
      noShow: 0,
      cancelled: 0,
    };
    docEntry.total += 1;
    if (row.status === "completed") docEntry.completed += 1;
    if (row.status === "no_show") docEntry.noShow += 1;
    if (row.status === "cancelled") docEntry.cancelled += 1;
    doctorMap.set(row.doctor_id, docEntry);

    const svcEntry = serviceMap.get(row.service_id) ?? {
      serviceName,
      total: 0,
      completed: 0,
    };
    svcEntry.total += 1;
    if (row.status === "completed") svcEntry.completed += 1;
    serviceMap.set(row.service_id, svcEntry);

    const monthKey = row.starts_at.slice(0, 7);
    const monthEntry = monthMap.get(monthKey) ?? {
      appointments: 0,
      completed: 0,
      paidRevenue: 0,
    };
    monthEntry.appointments += 1;
    if (row.status === "completed") monthEntry.completed += 1;
    monthMap.set(monthKey, monthEntry);

    appointmentRows.push({
      id: row.id,
      startsAt: row.starts_at,
      patientName,
      patientPhone,
      doctorName,
      serviceName,
      status: row.status,
      source: row.source,
    });
  }

  let paidRevenue = 0;
  let unpaidRevenue = 0;
  let paidInvoicesCount = 0;
  let unpaidInvoicesCount = 0;

  const invoiceRows: ReportInvoiceCsvRow[] = [];

  for (const inv of invoices) {
    const patient = Array.isArray(inv.patients) ? inv.patients[0] : inv.patients;
    const totalAmount = Number(inv.total_amount);

    if (inv.status === "paid") {
      paidRevenue += totalAmount;
      paidInvoicesCount += 1;

      const revenueMonthKey = (inv.paid_at ?? inv.created_at).slice(0, 7);
      const monthEntry = monthMap.get(revenueMonthKey) ?? {
        appointments: 0,
        completed: 0,
        paidRevenue: 0,
      };
      monthEntry.paidRevenue += totalAmount;
      monthMap.set(revenueMonthKey, monthEntry);
    } else if (inv.status === "unpaid") {
      unpaidRevenue += totalAmount;
      unpaidInvoicesCount += 1;
    }

    invoiceRows.push({
      invoiceNumber: inv.invoice_number,
      createdAt: inv.created_at,
      patientName: patient?.full_name ?? "Pasien",
      patientPhone: patient?.phone ?? "",
      subtotalAmount: Number(inv.subtotal_amount),
      discountAmount: Number(inv.discount_amount),
      totalAmount,
      currency: inv.currency,
      status: inv.status,
      paymentMethod: inv.payment_method ?? "",
      paidAt: inv.paid_at ?? "",
    });
  }

  const totalAppointments = appointments.length;
  const completionRate =
    totalAppointments > 0 ? Math.round((completedCount / totalAppointments) * 100) : 0;
  const noShowRate =
    totalAppointments > 0 ? Math.round((noShowCount / totalAppointments) * 100) : 0;
  const onlineSharePct =
    totalAppointments > 0 ? Math.round((onlineBookingCount / totalAppointments) * 100) : 0;

  const doctorStats: DoctorPerformanceStat[] = Array.from(doctorMap.entries())
    .map(([doctorId, item]) => ({
      doctorId,
      doctorName: item.doctorName,
      total: item.total,
      completed: item.completed,
      noShow: item.noShow,
      cancelled: item.cancelled,
      completionRate: item.total > 0 ? Math.round((item.completed / item.total) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);

  const serviceStats: ServicePopularityStat[] = Array.from(serviceMap.entries())
    .map(([serviceId, item]) => ({
      serviceId,
      serviceName: item.serviceName,
      total: item.total,
      completed: item.completed,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10);

  const monthlyTrend: MonthlyReportBucket[] = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, item]) => ({
      monthKey,
      label: formatMonthLabel(monthKey),
      appointments: item.appointments,
      completed: item.completed,
      paidRevenue: item.paidRevenue,
    }));

  return {
    rangeDays,
    kpis: {
      paidRevenue,
      unpaidRevenue,
      paidInvoicesCount,
      unpaidInvoicesCount,
      totalAppointments,
      completedCount,
      noShowCount,
      cancelledCount,
      completionRate,
      noShowRate,
      onlineBookingCount,
      walkInBookingCount,
      onlineSharePct,
    },
    doctorStats,
    serviceStats,
    monthlyTrend,
    appointmentRows,
    invoiceRows,
  };
}
