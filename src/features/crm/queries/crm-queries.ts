import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { CrmFollowupStatus } from "@/features/crm/schemas/crm-schemas";

export type PatientSegment = "new" | "regular" | "needs_recall" | "no_show_risk";

export interface CrmPatientItem {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  crm_tags: string[];
  crm_notes: string | null;
  total_appointments: number;
  completed_count: number;
  cancelled_or_no_show_count: number;
  last_visit_at: string | null;
  has_upcoming_booking: boolean;
  segment: PatientSegment;
}

export interface CrmFollowupItem {
  id: string;
  patient_id: string;
  patient_name: string;
  patient_phone: string;
  reason: string;
  due_date: string;
  status: CrmFollowupStatus;
  notes: string | null;
  contacted_at: string | null;
}

export interface ClinicCrmData {
  patients: CrmPatientItem[];
  followups: CrmFollowupItem[];
  segmentCounts: Record<PatientSegment, number>;
}

const SIX_MONTHS_MS = 180 * 86_400_000;

export async function getClinicCrmData(clinicId: string): Promise<ClinicCrmData> {
  const supabase = await createSupabaseServerClient();

  const [patientsRes, appointmentsRes, followupsRes] = await Promise.all([
    supabase
      .from("patients")
      .select("id, full_name, phone, email, crm_tags, crm_notes")
      .eq("clinic_id", clinicId)
      .order("full_name", { ascending: true })
      .limit(300),
    supabase
      .from("appointments")
      .select("patient_id, starts_at, status")
      .eq("clinic_id", clinicId)
      .order("starts_at", { ascending: false })
      .limit(1500),
    supabase
      .from("crm_followups")
      .select(
        "id, patient_id, reason, due_date, status, notes, contacted_at, patients!inner(full_name, phone)"
      )
      .eq("clinic_id", clinicId)
      .order("due_date", { ascending: true })
      .limit(200),
  ]);

  const nowMs = Date.now();
  const statsByPatient = new Map<
    string,
    {
      total: number;
      completed: number;
      cancelledOrNoShow: number;
      lastVisitAt: string | null;
      hasUpcoming: boolean;
    }
  >();

  for (const appt of appointmentsRes.data ?? []) {
    const existing = statsByPatient.get(appt.patient_id) ?? {
      total: 0,
      completed: 0,
      cancelledOrNoShow: 0,
      lastVisitAt: null,
      hasUpcoming: false,
    };

    existing.total += 1;
    if (appt.status === "completed") {
      existing.completed += 1;
      if (!existing.lastVisitAt) {
        existing.lastVisitAt = appt.starts_at;
      }
    }
    if (appt.status === "cancelled" || appt.status === "no_show") {
      existing.cancelledOrNoShow += 1;
    }
    if (
      (appt.status === "pending" || appt.status === "confirmed" || appt.status === "checked_in") &&
      new Date(appt.starts_at).getTime() >= nowMs
    ) {
      existing.hasUpcoming = true;
    }
    if (!existing.lastVisitAt && appt.status !== "cancelled" && appt.status !== "no_show") {
      existing.lastVisitAt = appt.starts_at;
    }

    statsByPatient.set(appt.patient_id, existing);
  }

  const segmentCounts: Record<PatientSegment, number> = {
    new: 0,
    regular: 0,
    needs_recall: 0,
    no_show_risk: 0,
  };

  const patients: CrmPatientItem[] = (patientsRes.data ?? []).map((patient) => {
    const stats = statsByPatient.get(patient.id) ?? {
      total: 0,
      completed: 0,
      cancelledOrNoShow: 0,
      lastVisitAt: null,
      hasUpcoming: false,
    };

    let segment: PatientSegment = "new";
    const lastVisitAgeMs = stats.lastVisitAt
      ? nowMs - new Date(stats.lastVisitAt).getTime()
      : null;

    if (stats.cancelledOrNoShow >= 2) {
      segment = "no_show_risk";
    } else if (lastVisitAgeMs !== null && lastVisitAgeMs > SIX_MONTHS_MS && !stats.hasUpcoming) {
      segment = "needs_recall";
    } else if (stats.completed >= 2 || stats.total >= 2) {
      segment = "regular";
    } else {
      segment = "new";
    }

    segmentCounts[segment] += 1;

    return {
      id: patient.id,
      full_name: patient.full_name,
      phone: patient.phone,
      email: patient.email,
      crm_tags: patient.crm_tags ?? [],
      crm_notes: patient.crm_notes,
      total_appointments: stats.total,
      completed_count: stats.completed,
      cancelled_or_no_show_count: stats.cancelledOrNoShow,
      last_visit_at: stats.lastVisitAt,
      has_upcoming_booking: stats.hasUpcoming,
      segment,
    };
  });

  const followups: CrmFollowupItem[] = (followupsRes.data ?? []).map((row) => {
    const patient = Array.isArray(row.patients) ? row.patients[0] : row.patients;
    return {
      id: row.id,
      patient_id: row.patient_id,
      patient_name: patient?.full_name ?? "Pasien",
      patient_phone: patient?.phone ?? "",
      reason: row.reason,
      due_date: row.due_date,
      status: row.status as CrmFollowupStatus,
      notes: row.notes,
      contacted_at: row.contacted_at,
    };
  });

  return {
    patients,
    followups,
    segmentCounts,
  };
}
