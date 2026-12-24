import "server-only";
import type { BreakdownItem, DailyChartPoint } from "@/components/shared/DashboardCharts";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { addDaysToIsoDate, getTodayIsoInTimezone } from "@/lib/utils/date";
import type { AppointmentSource, AppointmentStatus } from "@/types/database.types";

export interface DashboardAppointmentSummary {
  id: string;
  doctor_id: string;
  patient_id: string;
  doctor_name: string;
  service_name: string;
  duration_minutes: number;
  patient_name: string;
  patient_phone: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  source: AppointmentSource;
}

export interface AdminDashboardData {
  activeDoctorsCount: number;
  activeServicesCount: number;
  activeSchedulesCount: number;
  totalPatientsCount: number;
  todayCount: number;
  pendingCount: number;
  upcomingWeekCount: number;
  cancelledOrNoShowRecentCount: number;
  paidRevenue30d: number;
  paidInvoices30dCount: number;
  unpaidRevenueTotal: number;
  unpaidInvoicesCount: number;
  upcomingAppointments: DashboardAppointmentSummary[];
  dailyTrend: DailyChartPoint[];
  statusBreakdown: BreakdownItem[];
  topServices: BreakdownItem[];
}

export interface DoctorDashboardData {
  doctorProfile: { id: string; full_name: string; specialty: string | null } | null;
  todayAppointments: DashboardAppointmentSummary[];
  upcomingAppointments: DashboardAppointmentSummary[];
  weeklySchedulesCount: number;
  upcomingOverridesCount: number;
  dailyLoad: DailyChartPoint[];
  statusBreakdown: BreakdownItem[];
}

export interface FrontOfficeCalendarDay {
  dateIso: string;
  shortDay: string;
  dayNum: string;
  monthShort: string;
  count: number;
}

export interface FrontOfficeCalendarAppointment extends DashboardAppointmentSummary {
  dateIso: string;
  startTimeLabel: string;
  endTimeLabel: string;
  formattedDateTime: string;
}

export interface FrontOfficeDoctorPulse {
  id: string;
  full_name: string;
  todayCount: number;
}

export interface ReceptionistDashboardData {
  todayIso: string;
  todayTotal: number;
  pendingTotal: number;
  confirmedTodayTotal: number;
  checkedInTotal: number;
  completedTodayTotal: number;
  unpaidInvoicesCount: number;
  unpaidInvoicesTotal: number;
  dueFollowupsCount: number;
  pendingAppointments: DashboardAppointmentSummary[];
  todayAppointments: DashboardAppointmentSummary[];
  calendarDays: FrontOfficeCalendarDay[];
  calendarAppointments: FrontOfficeCalendarAppointment[];
  activeDoctors: FrontOfficeDoctorPulse[];
  todayByDoctor: BreakdownItem[];
  sourceBreakdown: BreakdownItem[];
}

function mapAppointmentRow(row: {
  id: string;
  doctor_id: string;
  patient_id: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  source: AppointmentSource;
  doctors: { full_name: string } | { full_name: string }[] | null;
  services:
    | { name: string; duration_minutes: number }
    | { name: string; duration_minutes: number }[]
    | null;
  patients: { full_name: string; phone: string } | { full_name: string; phone: string }[] | null;
}): DashboardAppointmentSummary {
  const doctor = Array.isArray(row.doctors) ? row.doctors[0] : row.doctors;
  const service = Array.isArray(row.services) ? row.services[0] : row.services;
  const patient = Array.isArray(row.patients) ? row.patients[0] : row.patients;

  return {
    id: row.id,
    doctor_id: row.doctor_id,
    patient_id: row.patient_id,
    doctor_name: doctor?.full_name ?? "Dokter",
    service_name: service?.name ?? "Layanan",
    duration_minutes: service?.duration_minutes ?? 30,
    patient_name: patient?.full_name ?? "Pasien",
    patient_phone: patient?.phone ?? "",
    starts_at: row.starts_at,
    ends_at: row.ends_at,
    status: row.status,
    source: row.source,
  };
}

export async function getAdminDashboardData(
  clinicId: string,
  clinicTimezone: string
): Promise<AdminDashboardData> {
  const supabase = await createSupabaseServerClient();
  const todayIso = getTodayIsoInTimezone(clinicTimezone);
  const weekAheadIso = addDaysToIsoDate(todayIso, 7);
  const thirtyDaysAgoIso = new Date(Date.now() - 30 * 86_400_000).toISOString();

  const [doctorsRes, servicesRes, schedulesRes, patientsRes, appointmentsRes, invoicesRes] =
    await Promise.all([
      supabase
        .from("doctors")
        .select("id", { count: "exact", head: true })
        .eq("clinic_id", clinicId)
        .eq("is_active", true),
      supabase
        .from("services")
        .select("id", { count: "exact", head: true })
        .eq("clinic_id", clinicId)
        .eq("is_active", true),
      supabase
        .from("doctor_schedules")
        .select("id", { count: "exact", head: true })
        .eq("clinic_id", clinicId)
        .eq("is_active", true),
      supabase
        .from("patients")
        .select("id", { count: "exact", head: true })
        .eq("clinic_id", clinicId),
      supabase
        .from("appointments")
        .select(
          "id, doctor_id, patient_id, starts_at, ends_at, status, source, doctors!inner(full_name), services!inner(name, duration_minutes), patients!inner(full_name, phone)"
        )
        .eq("clinic_id", clinicId)
        .gte("starts_at", thirtyDaysAgoIso)
        .order("starts_at", { ascending: true })
        .limit(300),
      supabase
        .from("invoices")
        .select("status, total_amount, paid_at, created_at")
        .eq("clinic_id", clinicId)
        .in("status", ["paid", "unpaid"])
        .gte("created_at", thirtyDaysAgoIso)
        .limit(500),
    ]);

  const allRows = (appointmentsRes.data ?? []).map(mapAppointmentRow);
  const nowMs = Date.now();

  let todayCount = 0;
  let pendingCount = 0;
  let upcomingWeekCount = 0;
  let cancelledOrNoShowRecentCount = 0;
  const upcomingAppointments: DashboardAppointmentSummary[] = [];

  for (const row of allRows) {
    const rowDate = getTodayIsoInTimezone(clinicTimezone, new Date(row.starts_at));
    const startMs = new Date(row.starts_at).getTime();

    if (rowDate === todayIso && row.status !== "cancelled") {
      todayCount += 1;
    }
    if (row.status === "pending" && startMs >= nowMs) {
      pendingCount += 1;
    }
    if (
      rowDate >= todayIso &&
      rowDate <= weekAheadIso &&
      (row.status === "pending" || row.status === "confirmed" || row.status === "checked_in")
    ) {
      upcomingWeekCount += 1;
    }
    if (row.status === "cancelled" || row.status === "no_show") {
      cancelledOrNoShowRecentCount += 1;
    }
    if (
      startMs >= nowMs &&
      (row.status === "pending" || row.status === "confirmed" || row.status === "checked_in") &&
      upcomingAppointments.length < 6
    ) {
      upcomingAppointments.push(row);
    }
  }

  const dailyMap = new Map<string, number>();
  const last7Dates: string[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const iso = addDaysToIsoDate(todayIso, offset);
    last7Dates.push(iso);
    dailyMap.set(iso, 0);
  }

  let completedCount = 0;
  let confirmedOrCheckedInCount = 0;
  let pendingAllCount = 0;
  const serviceCounts = new Map<string, number>();

  for (const row of allRows) {
    const rowDate = getTodayIsoInTimezone(clinicTimezone, new Date(row.starts_at));
    if (dailyMap.has(rowDate) && row.status !== "cancelled") {
      dailyMap.set(rowDate, (dailyMap.get(rowDate) ?? 0) + 1);
    }
    if (row.status === "completed") completedCount += 1;
    else if (row.status === "confirmed" || row.status === "checked_in") confirmedOrCheckedInCount += 1;
    else if (row.status === "pending") pendingAllCount += 1;

    serviceCounts.set(row.service_name, (serviceCounts.get(row.service_name) ?? 0) + 1);
  }

  const dailyTrend: DailyChartPoint[] = last7Dates.map((iso) => ({
    label: iso.slice(5),
    value: dailyMap.get(iso) ?? 0,
  }));

  const statusBreakdown: BreakdownItem[] = [
    { label: "Selesai", value: completedCount },
    { label: "Terkonfirmasi / Check-in", value: confirmedOrCheckedInCount },
    { label: "Menunggu Konfirmasi", value: pendingAllCount },
    { label: "Batal / Tidak Hadir", value: cancelledOrNoShowRecentCount },
  ];

  const topServices: BreakdownItem[] = Array.from(serviceCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([label, value]) => ({ label, value }));

  let paidRevenue30d = 0;
  let paidInvoices30dCount = 0;
  let unpaidRevenueTotal = 0;
  let unpaidInvoicesCount = 0;

  for (const inv of invoicesRes.data ?? []) {
    const amount = Number(inv.total_amount ?? 0);
    if (inv.status === "paid") {
      paidRevenue30d += amount;
      paidInvoices30dCount += 1;
    } else if (inv.status === "unpaid") {
      unpaidRevenueTotal += amount;
      unpaidInvoicesCount += 1;
    }
  }

  return {
    activeDoctorsCount: doctorsRes.count ?? 0,
    activeServicesCount: servicesRes.count ?? 0,
    activeSchedulesCount: schedulesRes.count ?? 0,
    totalPatientsCount: patientsRes.count ?? 0,
    todayCount,
    pendingCount,
    upcomingWeekCount,
    cancelledOrNoShowRecentCount,
    paidRevenue30d,
    paidInvoices30dCount,
    unpaidRevenueTotal,
    unpaidInvoicesCount,
    upcomingAppointments,
    dailyTrend,
    statusBreakdown,
    topServices,
  };
}

export async function getDoctorDashboardData(
  clinicId: string,
  memberId: string,
  clinicTimezone: string
): Promise<DoctorDashboardData> {
  const supabase = await createSupabaseServerClient();
  const todayIso = getTodayIsoInTimezone(clinicTimezone);

  const { data: doctor } = await supabase
    .from("doctors")
    .select("id, full_name, specialty")
    .eq("clinic_id", clinicId)
    .eq("member_id", memberId)
    .maybeSingle();

  if (!doctor) {
    return {
      doctorProfile: null,
      todayAppointments: [],
      upcomingAppointments: [],
      weeklySchedulesCount: 0,
      upcomingOverridesCount: 0,
      dailyLoad: [],
      statusBreakdown: [],
    };
  }

  const startOfLookback = new Date(Date.now() - 30 * 86_400_000).toISOString();

  const [appointmentsRes, schedulesRes, overridesRes] = await Promise.all([
    supabase
      .from("appointments")
      .select(
        "id, doctor_id, patient_id, starts_at, ends_at, status, source, doctors!inner(full_name), services!inner(name, duration_minutes), patients!inner(full_name, phone)"
      )
      .eq("clinic_id", clinicId)
      .eq("doctor_id", doctor.id)
      .gte("starts_at", startOfLookback)
      .order("starts_at", { ascending: true })
      .limit(100),
    supabase
      .from("doctor_schedules")
      .select("id", { count: "exact", head: true })
      .eq("clinic_id", clinicId)
      .eq("doctor_id", doctor.id)
      .eq("is_active", true),
    supabase
      .from("schedule_overrides")
      .select("id", { count: "exact", head: true })
      .eq("clinic_id", clinicId)
      .eq("doctor_id", doctor.id)
      .gte("override_date", todayIso),
  ]);

  const mapped = (appointmentsRes.data ?? []).map(mapAppointmentRow);
  const todayAppointments = mapped.filter(
    (row) => getTodayIsoInTimezone(clinicTimezone, new Date(row.starts_at)) === todayIso
  );
  const upcomingAppointments = mapped
    .filter(
      (row) =>
        getTodayIsoInTimezone(clinicTimezone, new Date(row.starts_at)) > todayIso &&
        (row.status === "pending" || row.status === "confirmed")
    )
    .slice(0, 6);

  const next7Dates: string[] = [];
  const loadMap = new Map<string, number>();
  for (let offset = 0; offset < 7; offset += 1) {
    const iso = addDaysToIsoDate(todayIso, offset);
    next7Dates.push(iso);
    loadMap.set(iso, 0);
  }

  let docCompleted = 0;
  let docActive = 0;
  let docCancelled = 0;

  for (const row of mapped) {
    const rowDate = getTodayIsoInTimezone(clinicTimezone, new Date(row.starts_at));
    if (loadMap.has(rowDate) && row.status !== "cancelled") {
      loadMap.set(rowDate, (loadMap.get(rowDate) ?? 0) + 1);
    }
    if (row.status === "completed") docCompleted += 1;
    else if (row.status === "cancelled" || row.status === "no_show") docCancelled += 1;
    else docActive += 1;
  }

  return {
    doctorProfile: doctor,
    todayAppointments,
    upcomingAppointments,
    weeklySchedulesCount: schedulesRes.count ?? 0,
    upcomingOverridesCount: overridesRes.count ?? 0,
    dailyLoad: next7Dates.map((iso) => ({ label: iso.slice(5), value: loadMap.get(iso) ?? 0 })),
    statusBreakdown: [
      { label: "Selesai", value: docCompleted },
      { label: "Terjadwal / Check-in", value: docActive },
      { label: "Batal / Tidak Hadir", value: docCancelled },
    ],
  };
}

const SHORT_DAYS_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"] as const;
const SHORT_MONTHS_ID = [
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

function parseIsoDateMeta(dateIso: string): { shortDay: string; dayNum: string; monthShort: string } {
  const [y, m, d] = dateIso.split("-").map(Number);
  const utcDate = new Date(Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1));
  return {
    shortDay: SHORT_DAYS_ID[utcDate.getUTCDay()] ?? "",
    dayNum: String(d ?? 1).padStart(2, "0"),
    monthShort: SHORT_MONTHS_ID[(m ?? 1) - 1] ?? "",
  };
}

export async function getReceptionistDashboardData(
  clinicId: string,
  clinicTimezone: string
): Promise<ReceptionistDashboardData> {
  const supabase = await createSupabaseServerClient();
  const todayIso = getTodayIsoInTimezone(clinicTimezone);
  const sevenDaysEndIso = addDaysToIsoDate(todayIso, 6);
  const startOfLookback = new Date(Date.now() - 30 * 86_400_000).toISOString();

  const [appointmentsRes, doctorsRes, unpaidInvoicesRes, dueFollowupsRes] = await Promise.all([
    supabase
      .from("appointments")
      .select(
        "id, doctor_id, patient_id, starts_at, ends_at, status, source, doctors!inner(full_name), services!inner(name, duration_minutes), patients!inner(full_name, phone)"
      )
      .eq("clinic_id", clinicId)
      .gte("starts_at", startOfLookback)
      .order("starts_at", { ascending: true })
      .limit(300),
    supabase
      .from("doctors")
      .select("id, full_name")
      .eq("clinic_id", clinicId)
      .eq("is_active", true)
      .order("full_name", { ascending: true }),
    supabase
      .from("invoices")
      .select("total_amount")
      .eq("clinic_id", clinicId)
      .eq("status", "unpaid"),
    supabase
      .from("crm_followups")
      .select("id", { count: "exact", head: true })
      .eq("clinic_id", clinicId)
      .eq("status", "pending")
      .lte("due_date", todayIso),
  ]);

  const mapped = (appointmentsRes.data ?? []).map(mapAppointmentRow);
  const nowMs = Date.now();

  const todayAppointments = mapped.filter(
    (row) => getTodayIsoInTimezone(clinicTimezone, new Date(row.starts_at)) === todayIso
  );
  const pendingAppointments = mapped
    .filter((row) => row.status === "pending" && new Date(row.starts_at).getTime() >= nowMs)
    .slice(0, 12);

  const byDoctorNameMap = new Map<string, number>();
  const byDoctorIdMap = new Map<string, number>();
  for (const row of todayAppointments) {
    if (row.status !== "cancelled") {
      byDoctorNameMap.set(row.doctor_name, (byDoctorNameMap.get(row.doctor_name) ?? 0) + 1);
      byDoctorIdMap.set(row.doctor_id, (byDoctorIdMap.get(row.doctor_id) ?? 0) + 1);
    }
  }

  const timeFormatter = new Intl.DateTimeFormat("id-ID", {
    timeZone: clinicTimezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
    timeZone: clinicTimezone,
    dateStyle: "medium",
    timeStyle: "short",
  });

  const dayCountMap = new Map<string, number>();
  const calendarDateIsos: string[] = [];
  for (let offset = 0; offset < 7; offset += 1) {
    const iso = addDaysToIsoDate(todayIso, offset);
    calendarDateIsos.push(iso);
    dayCountMap.set(iso, 0);
  }

  const calendarAppointments: FrontOfficeCalendarAppointment[] = [];
  for (const row of mapped) {
    const rowDateIso = getTodayIsoInTimezone(clinicTimezone, new Date(row.starts_at));
    if (rowDateIso >= todayIso && rowDateIso <= sevenDaysEndIso && row.status !== "cancelled") {
      dayCountMap.set(rowDateIso, (dayCountMap.get(rowDateIso) ?? 0) + 1);
      calendarAppointments.push({
        ...row,
        dateIso: rowDateIso,
        startTimeLabel: timeFormatter.format(new Date(row.starts_at)),
        endTimeLabel: timeFormatter.format(new Date(row.ends_at)),
        formattedDateTime: dateTimeFormatter.format(new Date(row.starts_at)),
      });
    }
  }

  const calendarDays: FrontOfficeCalendarDay[] = calendarDateIsos.map((dateIso) => {
    const meta = parseIsoDateMeta(dateIso);
    return {
      dateIso,
      ...meta,
      count: dayCountMap.get(dateIso) ?? 0,
    };
  });

  const activeDoctors: FrontOfficeDoctorPulse[] = (doctorsRes.data ?? []).map((doc) => ({
    id: doc.id,
    full_name: doc.full_name,
    todayCount: byDoctorIdMap.get(doc.id) ?? 0,
  }));

  const unpaidInvoices = unpaidInvoicesRes.data ?? [];
  const unpaidInvoicesTotal = unpaidInvoices.reduce(
    (sum, item) => sum + Number(item.total_amount ?? 0),
    0
  );

  const publicSourceCount = mapped.filter((row) => row.source === "public_booking").length;
  const dashboardSourceCount = mapped.filter((row) => row.source === "dashboard").length;

  return {
    todayIso,
    todayTotal: todayAppointments.filter((row) => row.status !== "cancelled").length,
    pendingTotal: pendingAppointments.length,
    confirmedTodayTotal: todayAppointments.filter((row) => row.status === "confirmed").length,
    checkedInTotal: todayAppointments.filter((row) => row.status === "checked_in").length,
    completedTodayTotal: todayAppointments.filter((row) => row.status === "completed").length,
    unpaidInvoicesCount: unpaidInvoices.length,
    unpaidInvoicesTotal,
    dueFollowupsCount: dueFollowupsRes.count ?? 0,
    pendingAppointments,
    todayAppointments,
    calendarDays,
    calendarAppointments,
    activeDoctors,
    todayByDoctor: Array.from(byDoctorNameMap.entries()).map(([label, value]) => ({
      label,
      value,
    })),
    sourceBreakdown: [
      { label: "Booking Online (Halaman Publik)", value: publicSourceCount },
      { label: "Input Manual / Walk-in", value: dashboardSourceCount },
    ],
  };
}
