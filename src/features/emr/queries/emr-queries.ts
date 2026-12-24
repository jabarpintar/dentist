import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { odontogramMapSchema, type ToothCondition } from "@/features/emr/schemas/emr-schemas";

export const MEDICAL_ATTACHMENTS_BUCKET = "medical-attachments";

export interface PatientEmrBasicInfo {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
}

export interface PatientMedicalProfileRecord {
  blood_type: string | null;
  allergies: string | null;
  medical_conditions: string | null;
  current_medications: string | null;
  notes: string | null;
  odontogram_map: Record<string, ToothCondition>;
  updated_at: string;
}

export interface MedicalRecordListItem {
  id: string;
  visit_date: string;
  doctor_name: string | null;
  tooth_numbers: string[];
  subjective: string;
  objective: string | null;
  assessment: string;
  plan: string;
  prescription: string | null;
  attachment_signed_url: string | null;
  created_at: string;
}

export interface PatientEmrDetail {
  patient: PatientEmrBasicInfo;
  profile: PatientMedicalProfileRecord | null;
  records: MedicalRecordListItem[];
  doctors: Array<{ id: string; full_name: string }>;
}

export async function getPatientEmrDetail(
  clinicId: string,
  patientId: string
): Promise<PatientEmrDetail | null> {
  const supabase = await createSupabaseServerClient();

  const [patientRes, profileRes, recordsRes, doctorsRes] = await Promise.all([
    supabase
      .from("patients")
      .select("id, full_name, phone, email")
      .eq("clinic_id", clinicId)
      .eq("id", patientId)
      .maybeSingle(),
    supabase
      .from("patient_medical_profiles")
      .select(
        "blood_type, allergies, medical_conditions, current_medications, notes, odontogram_map, updated_at"
      )
      .eq("clinic_id", clinicId)
      .eq("patient_id", patientId)
      .maybeSingle(),
    supabase
      .from("medical_records")
      .select(
        "id, visit_date, tooth_numbers, subjective, objective, assessment, plan, prescription, attachment_path, created_at, doctors(full_name)"
      )
      .eq("clinic_id", clinicId)
      .eq("patient_id", patientId)
      .order("visit_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("doctors")
      .select("id, full_name")
      .eq("clinic_id", clinicId)
      .eq("is_active", true)
      .order("full_name", { ascending: true }),
  ]);

  if (patientRes.error || !patientRes.data) {
    return null;
  }

  const rawRecords = recordsRes.data ?? [];
  const records: MedicalRecordListItem[] = await Promise.all(
    rawRecords.map(async (row) => {
      const doctor = Array.isArray(row.doctors) ? row.doctors[0] : row.doctors;
      let signedUrl: string | null = null;
      if (row.attachment_path) {
        const { data: signed } = await supabase.storage
          .from(MEDICAL_ATTACHMENTS_BUCKET)
          .createSignedUrl(row.attachment_path, 600);
        signedUrl = signed?.signedUrl ?? null;
      }

      return {
        id: row.id,
        visit_date: row.visit_date,
        doctor_name: doctor?.full_name ?? null,
        tooth_numbers: row.tooth_numbers ?? [],
        subjective: row.subjective,
        objective: row.objective,
        assessment: row.assessment,
        plan: row.plan,
        prescription: row.prescription ?? null,
        attachment_signed_url: signedUrl,
        created_at: row.created_at,
      };
    })
  );

  const parsedOdontogram = odontogramMapSchema.safeParse(profileRes.data?.odontogram_map ?? {});

  return {
    patient: patientRes.data,
    profile: profileRes.data
      ? {
          ...profileRes.data,
          odontogram_map: parsedOdontogram.success ? parsedOdontogram.data : {},
        }
      : null,
    records,
    doctors: doctorsRes.data ?? [],
  };
}
