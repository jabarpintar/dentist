export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ClinicRole = "clinic_admin" | "doctor" | "receptionist";

export type AppointmentStatus =
  | "pending"
  | "confirmed"
  | "checked_in"
  | "completed"
  | "cancelled"
  | "no_show";

export type AppointmentSource = "public_booking" | "dashboard";

export interface Database {
  public: {
    Tables: {
      clinics: {
        Row: {
          id: string;
          name: string;
          slug: string;
          timezone: string;
          phone: string | null;
          email: string | null;
          address: string | null;
          description: string | null;
          logo_path: string | null;
          google_review_url: string | null;
          slot_interval_minutes: number;
          buffer_minutes: number;
          min_booking_notice_minutes: number;
          max_booking_advance_days: number;
          doctor_can_manage_own_overrides: boolean;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          timezone?: string;
          phone?: string | null;
          email?: string | null;
          address?: string | null;
          description?: string | null;
          logo_path?: string | null;
          google_review_url?: string | null;
          slot_interval_minutes?: number;
          buffer_minutes?: number;
          min_booking_notice_minutes?: number;
          max_booking_advance_days?: number;
          doctor_can_manage_own_overrides?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          timezone?: string;
          phone?: string | null;
          email?: string | null;
          address?: string | null;
          description?: string | null;
          logo_path?: string | null;
          google_review_url?: string | null;
          slot_interval_minutes?: number;
          buffer_minutes?: number;
          min_booking_notice_minutes?: number;
          max_booking_advance_days?: number;
          doctor_can_manage_own_overrides?: boolean;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string;
          avatar_path: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string;
          avatar_path?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          avatar_path?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      clinic_members: {
        Row: {
          id: string;
          clinic_id: string;
          user_id: string;
          role: ClinicRole;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          clinic_id: string;
          user_id: string;
          role: ClinicRole;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          clinic_id?: string;
          user_id?: string;
          role?: ClinicRole;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "clinic_members_clinic_id_fkey";
            columns: ["clinic_id"];
            isOneToOne: false;
            referencedRelation: "clinics";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "clinic_members_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      clinic_invitations: {
        Row: {
          id: string;
          clinic_id: string;
          email: string;
          role: ClinicRole;
          invite_token: string;
          invited_by_user_id: string | null;
          expires_at: string;
          accepted_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          clinic_id: string;
          email: string;
          role: ClinicRole;
          invite_token?: string;
          invited_by_user_id?: string | null;
          expires_at?: string;
          accepted_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          clinic_id?: string;
          email?: string;
          role?: ClinicRole;
          invite_token?: string;
          invited_by_user_id?: string | null;
          expires_at?: string;
          accepted_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "clinic_invitations_clinic_id_fkey";
            columns: ["clinic_id"];
            isOneToOne: false;
            referencedRelation: "clinics";
            referencedColumns: ["id"];
          },
        ];
      };
      doctors: {
        Row: {
          id: string;
          clinic_id: string;
          member_id: string | null;
          full_name: string;
          specialty: string | null;
          bio: string | null;
          avatar_path: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          clinic_id: string;
          member_id?: string | null;
          full_name: string;
          specialty?: string | null;
          bio?: string | null;
          avatar_path?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          clinic_id?: string;
          member_id?: string | null;
          full_name?: string;
          specialty?: string | null;
          bio?: string | null;
          avatar_path?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "doctors_clinic_id_fkey";
            columns: ["clinic_id"];
            isOneToOne: false;
            referencedRelation: "clinics";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "doctors_member_same_clinic_fk";
            columns: ["clinic_id", "member_id"];
            isOneToOne: false;
            referencedRelation: "clinic_members";
            referencedColumns: ["clinic_id", "id"];
          },
        ];
      };
      services: {
        Row: {
          id: string;
          clinic_id: string;
          name: string;
          description: string | null;
          duration_minutes: number;
          display_price_amount: number | null;
          display_price_currency: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          clinic_id: string;
          name: string;
          description?: string | null;
          duration_minutes: number;
          display_price_amount?: number | null;
          display_price_currency?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          clinic_id?: string;
          name?: string;
          description?: string | null;
          duration_minutes?: number;
          display_price_amount?: number | null;
          display_price_currency?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "services_clinic_id_fkey";
            columns: ["clinic_id"];
            isOneToOne: false;
            referencedRelation: "clinics";
            referencedColumns: ["id"];
          },
        ];
      };
      doctor_services: {
        Row: {
          clinic_id: string;
          doctor_id: string;
          service_id: string;
          created_at: string;
        };
        Insert: {
          clinic_id: string;
          doctor_id: string;
          service_id: string;
          created_at?: string;
        };
        Update: {
          clinic_id?: string;
          doctor_id?: string;
          service_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "doctor_services_doctor_fk";
            columns: ["clinic_id", "doctor_id"];
            isOneToOne: false;
            referencedRelation: "doctors";
            referencedColumns: ["clinic_id", "id"];
          },
          {
            foreignKeyName: "doctor_services_service_fk";
            columns: ["clinic_id", "service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["clinic_id", "id"];
          },
        ];
      };
      doctor_schedules: {
        Row: {
          id: string;
          clinic_id: string;
          doctor_id: string;
          day_of_week: number;
          start_time: string;
          end_time: string;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          clinic_id: string;
          doctor_id: string;
          day_of_week: number;
          start_time: string;
          end_time: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          clinic_id?: string;
          doctor_id?: string;
          day_of_week?: number;
          start_time?: string;
          end_time?: string;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "doctor_schedules_doctor_fk";
            columns: ["clinic_id", "doctor_id"];
            isOneToOne: false;
            referencedRelation: "doctors";
            referencedColumns: ["clinic_id", "id"];
          },
        ];
      };
      schedule_overrides: {
        Row: {
          id: string;
          clinic_id: string;
          doctor_id: string;
          override_date: string;
          is_day_off: boolean;
          start_time: string | null;
          end_time: string | null;
          reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          clinic_id: string;
          doctor_id: string;
          override_date: string;
          is_day_off?: boolean;
          start_time?: string | null;
          end_time?: string | null;
          reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          clinic_id?: string;
          doctor_id?: string;
          override_date?: string;
          is_day_off?: boolean;
          start_time?: string | null;
          end_time?: string | null;
          reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "schedule_overrides_doctor_fk";
            columns: ["clinic_id", "doctor_id"];
            isOneToOne: false;
            referencedRelation: "doctors";
            referencedColumns: ["clinic_id", "id"];
          },
        ];
      };
      patients: {
        Row: {
          id: string;
          clinic_id: string;
          user_id: string | null;
          full_name: string;
          phone: string;
          normalized_phone: string;
          email: string | null;
          crm_tags: string[];
          crm_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          clinic_id: string;
          user_id?: string | null;
          full_name: string;
          phone: string;
          normalized_phone?: string;
          email?: string | null;
          crm_tags?: string[];
          crm_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          clinic_id?: string;
          user_id?: string | null;
          full_name?: string;
          phone?: string;
          normalized_phone?: string;
          email?: string | null;
          crm_tags?: string[];
          crm_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "patients_clinic_id_fkey";
            columns: ["clinic_id"];
            isOneToOne: false;
            referencedRelation: "clinics";
            referencedColumns: ["id"];
          },
        ];
      };
      patient_medical_profiles: {
        Row: {
          id: string;
          clinic_id: string;
          patient_id: string;
          blood_type: string | null;
          allergies: string | null;
          medical_conditions: string | null;
          current_medications: string | null;
          notes: string | null;
          odontogram_map: Json;
          updated_by_user_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          clinic_id: string;
          patient_id: string;
          blood_type?: string | null;
          allergies?: string | null;
          medical_conditions?: string | null;
          current_medications?: string | null;
          notes?: string | null;
          odontogram_map?: Json;
          updated_by_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          clinic_id?: string;
          patient_id?: string;
          blood_type?: string | null;
          allergies?: string | null;
          medical_conditions?: string | null;
          current_medications?: string | null;
          notes?: string | null;
          odontogram_map?: Json;
          updated_by_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "patient_medical_profiles_patient_fk";
            columns: ["clinic_id", "patient_id"];
            isOneToOne: true;
            referencedRelation: "patients";
            referencedColumns: ["clinic_id", "id"];
          },
        ];
      };
      medical_records: {
        Row: {
          id: string;
          clinic_id: string;
          patient_id: string;
          appointment_id: string | null;
          doctor_id: string | null;
          author_user_id: string | null;
          visit_date: string;
          tooth_numbers: string[];
          subjective: string;
          objective: string | null;
          assessment: string;
          plan: string;
          prescription: string | null;
          attachment_path: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          clinic_id: string;
          patient_id: string;
          appointment_id?: string | null;
          doctor_id?: string | null;
          author_user_id?: string | null;
          visit_date?: string;
          tooth_numbers?: string[];
          subjective: string;
          objective?: string | null;
          assessment: string;
          plan: string;
          prescription?: string | null;
          attachment_path?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          clinic_id?: string;
          patient_id?: string;
          appointment_id?: string | null;
          doctor_id?: string | null;
          author_user_id?: string | null;
          visit_date?: string;
          tooth_numbers?: string[];
          subjective?: string;
          objective?: string | null;
          assessment?: string;
          plan?: string;
          prescription?: string | null;
          attachment_path?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "medical_records_patient_fk";
            columns: ["clinic_id", "patient_id"];
            isOneToOne: false;
            referencedRelation: "patients";
            referencedColumns: ["clinic_id", "id"];
          },
          {
            foreignKeyName: "medical_records_doctor_fk";
            columns: ["clinic_id", "doctor_id"];
            isOneToOne: false;
            referencedRelation: "doctors";
            referencedColumns: ["clinic_id", "id"];
          },
        ];
      };
      medical_record_audit_logs: {
        Row: {
          id: string;
          clinic_id: string;
          patient_id: string;
          medical_record_id: string | null;
          actor_user_id: string;
          action: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          clinic_id: string;
          patient_id: string;
          medical_record_id?: string | null;
          actor_user_id: string;
          action: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          clinic_id?: string;
          patient_id?: string;
          medical_record_id?: string | null;
          actor_user_id?: string;
          action?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      crm_followups: {
        Row: {
          id: string;
          clinic_id: string;
          patient_id: string;
          reason: string;
          due_date: string;
          status: string;
          notes: string | null;
          created_by_user_id: string | null;
          contacted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          clinic_id: string;
          patient_id: string;
          reason: string;
          due_date: string;
          status?: string;
          notes?: string | null;
          created_by_user_id?: string | null;
          contacted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          clinic_id?: string;
          patient_id?: string;
          reason?: string;
          due_date?: string;
          status?: string;
          notes?: string | null;
          created_by_user_id?: string | null;
          contacted_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "crm_followups_patient_fk";
            columns: ["clinic_id", "patient_id"];
            isOneToOne: false;
            referencedRelation: "patients";
            referencedColumns: ["clinic_id", "id"];
          },
        ];
      };
      invoices: {
        Row: {
          id: string;
          clinic_id: string;
          patient_id: string;
          appointment_id: string | null;
          invoice_number: string;
          items: Json;
          subtotal_amount: number;
          discount_amount: number;
          total_amount: number;
          currency: string;
          status: string;
          payment_method: string | null;
          paid_at: string | null;
          notes: string | null;
          created_by_user_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          clinic_id: string;
          patient_id: string;
          appointment_id?: string | null;
          invoice_number: string;
          items?: Json;
          subtotal_amount: number;
          discount_amount?: number;
          total_amount: number;
          currency?: string;
          status?: string;
          payment_method?: string | null;
          paid_at?: string | null;
          notes?: string | null;
          created_by_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          clinic_id?: string;
          patient_id?: string;
          appointment_id?: string | null;
          invoice_number?: string;
          items?: Json;
          subtotal_amount?: number;
          discount_amount?: number;
          total_amount?: number;
          currency?: string;
          status?: string;
          payment_method?: string | null;
          paid_at?: string | null;
          notes?: string | null;
          created_by_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "invoices_patient_fk";
            columns: ["clinic_id", "patient_id"];
            isOneToOne: false;
            referencedRelation: "patients";
            referencedColumns: ["clinic_id", "id"];
          },
        ];
      };
      appointments: {
        Row: {
          id: string;
          clinic_id: string;
          doctor_id: string;
          service_id: string;
          patient_id: string;
          starts_at: string;
          ends_at: string;
          status: AppointmentStatus;
          source: AppointmentSource;
          booking_token: string;
          patient_notes: string | null;
          created_by_user_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          clinic_id: string;
          doctor_id: string;
          service_id: string;
          patient_id: string;
          starts_at: string;
          ends_at: string;
          status?: AppointmentStatus;
          source: AppointmentSource;
          booking_token?: string;
          patient_notes?: string | null;
          created_by_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          clinic_id?: string;
          doctor_id?: string;
          service_id?: string;
          patient_id?: string;
          starts_at?: string;
          ends_at?: string;
          status?: AppointmentStatus;
          source?: AppointmentSource;
          booking_token?: string;
          patient_notes?: string | null;
          created_by_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "appointments_doctor_fk";
            columns: ["clinic_id", "doctor_id"];
            isOneToOne: false;
            referencedRelation: "doctors";
            referencedColumns: ["clinic_id", "id"];
          },
          {
            foreignKeyName: "appointments_service_fk";
            columns: ["clinic_id", "service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["clinic_id", "id"];
          },
          {
            foreignKeyName: "appointments_patient_fk";
            columns: ["clinic_id", "patient_id"];
            isOneToOne: false;
            referencedRelation: "patients";
            referencedColumns: ["clinic_id", "id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_clinic_with_admin: {
        Args: {
          p_name: string;
          p_slug: string;
          p_timezone?: string;
          p_phone?: string | null;
          p_email?: string | null;
          p_address?: string | null;
        };
        Returns: {
          clinic_id: string;
          slug: string;
        }[];
      };
      get_public_clinic_by_slug: {
        Args: {
          p_slug: string;
        };
        Returns: {
          id: string;
          name: string;
          slug: string;
          timezone: string;
          phone: string | null;
          email: string | null;
          address: string | null;
          description: string | null;
          logo_path: string | null;
          google_review_url: string | null;
          slot_interval_minutes: number;
          buffer_minutes: number;
          min_booking_notice_minutes: number;
          max_booking_advance_days: number;
        }[];
      };
      get_public_clinic_catalog: {
        Args: {
          p_slug: string;
        };
        Returns: Json | null;
      };
      get_available_slots: {
        Args: {
          p_slug: string;
          p_doctor_id: string;
          p_service_id: string;
          p_date: string;
        };
        Returns: {
          starts_at: string;
          ends_at: string;
        }[];
      };
      get_next_available_dates: {
        Args: {
          p_slug: string;
          p_doctor_id: string;
          p_service_id: string;
          p_from_date?: string | null;
          p_scan_days?: number;
          p_limit?: number;
        };
        Returns: {
          available_date: string;
          slot_count: number;
          first_slot_starts_at: string;
        }[];
      };
      cancel_public_booking: {
        Args: {
          p_slug: string;
          p_appointment_id: string;
          p_booking_token: string;
        };
        Returns: {
          appointment_id: string;
          status: AppointmentStatus;
        }[];
      };
      get_public_booking_reschedule_context: {
        Args: {
          p_slug: string;
          p_appointment_id: string;
          p_booking_token: string;
        };
        Returns: {
          doctor_id: string;
          service_id: string;
          max_booking_advance_days: number;
        }[];
      };
      reschedule_public_booking: {
        Args: {
          p_slug: string;
          p_appointment_id: string;
          p_booking_token: string;
          p_new_starts_at: string;
        };
        Returns: {
          appointment_id: string;
          starts_at: string;
          ends_at: string;
        }[];
      };
      get_clinic_invitation_preview: {
        Args: {
          p_token: string;
        };
        Returns: {
          clinic_name: string;
          clinic_slug: string;
          email: string;
          role: ClinicRole;
          expires_at: string;
          is_accepted: boolean;
          is_expired: boolean;
        }[];
      };
      accept_clinic_invitation: {
        Args: {
          p_token: string;
        };
        Returns: {
          clinic_id: string;
          clinic_slug: string;
          role: ClinicRole;
        }[];
      };
      get_my_patient_appointments: {
        Args: Record<string, never>;
        Returns: {
          appointment_id: string;
          booking_token: string;
          clinic_name: string;
          clinic_slug: string;
          clinic_timezone: string;
          clinic_address: string | null;
          clinic_phone: string | null;
          doctor_name: string;
          service_name: string;
          duration_minutes: number;
          patient_name: string;
          starts_at: string;
          ends_at: string;
          status: AppointmentStatus;
        }[];
      };
      create_public_booking: {
        Args: {
          p_slug: string;
          p_doctor_id: string;
          p_service_id: string;
          p_starts_at: string;
          p_patient_name: string;
          p_patient_phone: string;
          p_patient_email?: string | null;
          p_patient_notes?: string | null;
        };
        Returns: {
          appointment_id: string;
          booking_token: string;
          starts_at: string;
          ends_at: string;
          status: AppointmentStatus;
          clinic_slug: string;
        }[];
      };
      create_public_booking_v2: {
        Args: {
          p_slug: string;
          p_service_id: string;
          p_starts_at: string;
          p_patient_name: string;
          p_patient_phone: string;
          p_doctor_id?: string | null;
          p_patient_email?: string | null;
          p_patient_notes?: string | null;
          p_idempotency_key?: string | null;
          p_privacy_consent?: boolean;
          p_whatsapp_reminder_consent?: boolean;
        };
        Returns: {
          appointment_id: string;
          booking_code: string;
          booking_token: string;
          doctor_id: string;
          doctor_name: string;
          starts_at: string;
          ends_at: string;
          status: AppointmentStatus;
          clinic_slug: string;
        }[];
      };
      lookup_public_booking_by_code: {
        Args: {
          p_slug: string;
          p_booking_code: string;
          p_patient_phone: string;
        };
        Returns: {
          appointment_id: string;
          booking_code: string;
          booking_token: string;
          clinic_name: string;
          clinic_slug: string;
          clinic_timezone: string;
          clinic_address: string | null;
          clinic_phone: string | null;
          doctor_name: string;
          service_name: string;
          duration_minutes: number;
          patient_name: string;
          starts_at: string;
          ends_at: string;
          status: AppointmentStatus;
        }[];
      };
      get_public_booking_confirmation: {
        Args: {
          p_slug: string;
          p_appointment_id: string;
          p_booking_token: string;
        };
        Returns: {
          appointment_id: string;
          clinic_name: string;
          clinic_slug: string;
          clinic_timezone: string;
          clinic_address: string | null;
          clinic_phone: string | null;
          doctor_name: string;
          service_name: string;
          duration_minutes: number;
          patient_name: string;
          starts_at: string;
          ends_at: string;
          status: AppointmentStatus;
        }[];
      };
      is_clinic_member: {
        Args: { p_clinic_id: string };
        Returns: boolean;
      };
      has_clinic_role: {
        Args: { p_clinic_id: string; p_roles: ClinicRole[] };
        Returns: boolean;
      };
      is_reserved_slug: {
        Args: { p_slug: string };
        Returns: boolean;
      };
    };
    Enums: {
      clinic_role: ClinicRole;
      appointment_status: AppointmentStatus;
      appointment_source: AppointmentSource;
    };
    CompositeTypes: Record<string, never>;
  };
}
