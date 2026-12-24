export function normalizeIndonesianPhone(rawPhone: string): string {
  const trimmed = rawPhone.trim();
  const digitsOnly = trimmed.replace(/[^0-9]/g, "");

  if (trimmed.startsWith("+")) {
    return `+${digitsOnly}`;
  }
  if (digitsOnly.startsWith("08")) {
    return `+62${digitsOnly.slice(1)}`;
  }
  if (digitsOnly.startsWith("62")) {
    return `+${digitsOnly}`;
  }
  return digitsOnly;
}

export function formatPhoneForWhatsApp(rawPhone: string): string | null {
  const normalized = normalizeIndonesianPhone(rawPhone).replace(/^\+/, "");
  if (normalized.length < 8) {
    return null;
  }
  return normalized;
}

export interface WhatsAppReminderParams {
  patientPhone: string;
  patientName: string;
  clinicName: string;
  doctorName: string;
  serviceName: string;
  formattedDateTime: string;
  clinicTimezone: string;
}

export function buildWhatsAppReminderUrl(params: WhatsAppReminderParams): string | null {
  const waPhone = formatPhoneForWhatsApp(params.patientPhone);
  if (!waPhone) {
    return null;
  }

  const message = [
    `Halo ${params.patientName},`,
    `Ini pengingat jadwal janji temu Anda di ${params.clinicName}:`,
    `- Layanan: ${params.serviceName}`,
    `- Dokter: ${params.doctorName}`,
    `- Waktu: ${params.formattedDateTime} (${params.clinicTimezone})`,
    "",
    "Mohon konfirmasi kehadiran Anda atau balas pesan ini jika perlu penjadwalan ulang. Terima kasih!",
  ].join("\n");

  return `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`;
}

export interface WhatsAppRecallParams {
  patientPhone: string;
  patientName: string;
  clinicName: string;
  reason: string;
  bookingUrl: string;
}

export function buildWhatsAppRecallUrl(params: WhatsAppRecallParams): string | null {
  const waPhone = formatPhoneForWhatsApp(params.patientPhone);
  if (!waPhone) {
    return null;
  }

  const message = [
    `Halo ${params.patientName},`,
    `Salam hangat dari ${params.clinicName}.`,
    `Kami ingin mengingatkan jadwal ${params.reason} Anda agar kesehatan gigi tetap terjaga.`,
    "",
    "Anda bisa memilih jadwal yang paling nyaman langsung lewat tautan berikut:",
    params.bookingUrl,
    "",
    "Jika ada pertanyaan, silakan balas pesan ini. Terima kasih!",
  ].join("\n");

  return `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`;
}

export interface WhatsAppReceiptParams {
  patientPhone: string;
  patientName: string;
  clinicName: string;
  invoiceNumber: string;
  formattedTotal: string;
  statusLabel: string;
  itemsSummary: string[];
  googleReviewUrl?: string | null;
}

export function buildWhatsAppReceiptAndReviewUrl(params: WhatsAppReceiptParams): string | null {
  const waPhone = formatPhoneForWhatsApp(params.patientPhone);
  if (!waPhone) {
    return null;
  }

  const lines = [
    `Halo ${params.patientName},`,
    `Terima kasih telah berkunjung ke ${params.clinicName}. Berikut ringkasan kuitansi Anda:`,
    `- No. Kuitansi: ${params.invoiceNumber}`,
    `- Status: ${params.statusLabel}`,
    ...params.itemsSummary.map((line) => `- ${line}`),
    `- Total: ${params.formattedTotal}`,
  ];

  if (params.googleReviewUrl) {
    lines.push(
      "",
      "Bila berkenan, bantu kami berkembang dengan memberikan ulasan singkat di Google Maps:",
      params.googleReviewUrl
    );
  }

  lines.push("", "Semoga sehat selalu!");
  return `https://wa.me/${waPhone}?text=${encodeURIComponent(lines.join("\n"))}`;
}
