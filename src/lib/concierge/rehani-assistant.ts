export interface ConciergeServiceInfo {
  id: string;
  name: string;
  duration_minutes: number;
  display_price_amount: number | null;
  display_price_currency: string;
}

export interface ConciergeDoctorInfo {
  id: string;
  full_name: string;
  specialty: string | null;
}

export interface ConciergeContext {
  clinicName: string;
  clinicSlug: string;
  clinicAddress?: string;
  clinicPhone?: string;
  baseUrl?: string;
  services: ConciergeServiceInfo[];
  doctors: ConciergeDoctorInfo[];
}

export interface ConciergeReply {
  text: string;
  suggestedAction?: {
    label: string;
    href: string;
  };
  externalAction?: {
    label: string;
    href: string;
  };
}

const DEFAULT_PHONE = "0811-1181-3052";
const DEFAULT_ADDRESS =
  "Jl. Bhayangkara No. 24A, Gunungpuyuh, Kota Sukabumi, Jawa Barat 43123";
const OFFICIAL_MAPS_URL = "https://maps.app.goo.gl/cnibyecztCWs2jS16";

const OPERATING_HOURS_SUMMARY =
  "Senin–Jumat 08.00–19.30 WIB, Sabtu 08.00–20.00 WIB, Minggu 12.00–16.00 WIB.";

const AI_DISCLAIMER =
  "Saya asisten otomatis dan tidak memberikan diagnosis medis.";

function formatRupiah(amount: number | null): string {
  if (amount === null || Number.isNaN(amount)) return "konfirmasi saat pemeriksaan";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  })
    .format(amount)
    .replace(/\s+/g, "");
}

function normalizeWaUrl(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, "").replace(/^0/, "62");
  return `https://wa.me/${digits}`;
}

function matchServiceByKeywords(
  msg: string,
  services: ConciergeServiceInfo[]
): ConciergeServiceInfo | null {
  const rules: ReadonlyArray<{ test: RegExp; match: RegExp }> = [
    { test: /(scaling|karang gigi|bersihin gigi|plak)/, match: /scaling/i },
    { test: /(behel|ortodonti|kawat gigi|brackets|brace)/, match: /(behel|ortodonti)/i },
    { test: /(pencabutan|cabut gigi|cabut)/, match: /cabut/i },
    { test: /(whitening|bleaching|pemutih|cerahkan gigi)/, match: /whitening/i },
    { test: /(konsultasi|periksa|check[\s-]?up|kontrol)/, match: /konsultasi/i },
  ];

  for (const rule of rules) {
    if (rule.test.test(msg)) {
      const found = services.find((svc) => rule.match.test(svc.name));
      if (found) return found;
    }
  }
  return null;
}

const OUT_OF_MENU_TREATMENTS: ReadonlyArray<{ pattern: RegExp; label: string }> = [
  { pattern: /\bveneer\b/, label: "veneer" },
  { pattern: /\b(implan|implant)\b/, label: "implan gigi" },
  { pattern: /\b(crown|mahkota|bridge|zirconia)\b/, label: "crown/bridge" },
  { pattern: /\b(saluran akar|psa|endodonti|perawatan saraf)\b/, label: "perawatan saluran akar" },
  { pattern: /\b(tambal|penambalan|tumpatan)\b/, label: "tambal gigi" },
  { pattern: /\b(gigi palsu|denture|protesa)\b/, label: "gigi palsu" },
  { pattern: /\b(rontgen|x[\s-]?ray|panoramik|cbct)\b/, label: "rontgen gigi" },
];

export function generateRehaniAssistantReply(
  rawMessage: string,
  context: ConciergeContext
): ConciergeReply {
  const msg = rawMessage.toLowerCase().trim();
  const clinicPhone = context.clinicPhone ?? DEFAULT_PHONE;
  const clinicAddress = context.clinicAddress ?? DEFAULT_ADDRESS;
  const waUrl = normalizeWaUrl(clinicPhone);
  const baseHref = context.baseUrl
    ? `${context.baseUrl.replace(/\/$/, "")}/${context.clinicSlug}/book`
    : `/${context.clinicSlug}/book`;
  const bookingUrl = context.baseUrl ? baseHref : "/#booking";
  const portalUrl = context.baseUrl
    ? `${context.baseUrl.replace(/\/$/, "")}/portal`
    : "/portal";

  // 1. Medical diagnosis / symptoms / urgent refusal (HIGHEST priority)
  if (
    /(diagnosis|diagnosa|penyakit apa|kenapa gigi|sakit banget|nyeri hebat|bengkak|berdarah|gusi bengkak|abses|infeksi|obat apa|resep obat|antibiotik|pereda nyeri|darurat|emergency|urgent|berdenyut|ngilu parah|patah|copot)/.test(
      msg
    )
  ) {
    return {
      text: `Saya asisten otomatis sehingga tidak dapat memberikan diagnosis atau anjuran obat. Untuk keluhan sakit, bengkak, atau kondisi mendesak, silakan hubungi admin manusia kami di ${clinicPhone} pada jam layanan (${OPERATING_HOURS_SUMMARY}) atau jadwalkan konsultasi langsung bersama dokter.`,
      suggestedAction: {
        label: "Jadwalkan Konsultasi",
        href: bookingUrl,
      },
      externalAction: {
        label: `WhatsApp ${clinicPhone}`,
        href: waUrl,
      },
    };
  }

  // 2. Upfront payment / DP policy (must precede general price regex containing "bayar")
  if (
    /(bayar di muka|biaya di muka|biaya muka|uang muka|bayar dulu|transfer dulu|\bdp\b|tanpa dp|harus bayar.*dulu|perlu bayar.*sebelum)/.test(
      msg
    )
  ) {
    return {
      text: `Tidak perlu. Booking online tanpa biaya di muka; pembayaran dilakukan di klinik setelah pemeriksaan dan tindakan selesai. Untuk rincian metode pembayaran, cicilan, atau asuransi, silakan konfirmasi ke admin WhatsApp ${clinicPhone} pada jam layanan.`,
      suggestedAction: {
        label: "Pilih Jadwal Online",
        href: bookingUrl,
      },
      externalAction: {
        label: "Tanya Admin WhatsApp",
        href: waUrl,
      },
    };
  }

  // 3. Opening hours / Sunday (must precede general price regex containing "berapa")
  if (
    /(minggu|sabtu|senin|selasa|rabu|kamis|jumat|jam buka|buka jam|jam berapa|buka ga|buka gak|buka tidak|tutup jam|operasional|hari libur|akhir pekan|weekend)/.test(
      msg
    )
  ) {
    const mentionsSunday = /minggu/.test(msg);
    const mentionsSaturday = /sabtu/.test(msg);
    const lead = mentionsSunday
      ? "Minggu kami buka pukul 12.00–16.00 WIB."
      : mentionsSaturday
        ? "Sabtu kami buka pukul 08.00–20.00 WIB."
        : "Kami buka tujuh hari dalam seminggu.";

    return {
      text: `${lead} Jam operasional lengkap: ${OPERATING_HOURS_SUMMARY} Di luar jam layanan, formulir booking online tetap bisa memilih slot hari berikutnya.`,
      suggestedAction: {
        label: "Lihat Jadwal Tersedia",
        href: bookingUrl,
      },
    };
  }

  // 4. Reschedule / cancel / Jadwal Saya
  if (
    /(reschedule|ubah jadwal|ganti jadwal|geser jadwal|batal|cancel|pembatalan|jadwal saya|kode booking|cek jadwal)/.test(
      msg
    )
  ) {
    return {
      text: `Untuk melihat, mengubah, atau membatalkan jadwal, gunakan menu “Jadwal Saya” dengan kode booking dan nomor WhatsApp (tanpa wajib login Gmail). Perubahan online tersedia minimal 2 jam sebelum jam kunjungan; untuk perubahan mendadak di hari-H silakan hubungi admin di ${clinicPhone}.`,
      suggestedAction: {
        label: "Buka Jadwal Saya",
        href: portalUrl,
      },
      externalAction: {
        label: "Hubungi Admin WhatsApp",
        href: waUrl,
      },
    };
  }

  // 5. Location / address / Maps
  if (/(alamat|lokasi|dimana|di mana|maps|rute|arah|patokan|sukabumi|bhayangkara|gunungpuyuh)/.test(msg)) {
    return {
      text: `${clinicAddress}. Untuk informasi parkir dan aksesibilitas, silakan konfirmasi langsung ke admin kami di ${clinicPhone}.`,
      suggestedAction: {
        label: "Booking Kunjungan",
        href: bookingUrl,
      },
      externalAction: {
        label: "Buka Google Maps",
        href: OFFICIAL_MAPS_URL,
      },
    };
  }

  // 6. Specific service listed in menu
  const matchedService = matchServiceByKeywords(msg, context.services);
  if (matchedService) {
    return {
      text: `${matchedService.name} mulai ${formatRupiah(matchedService.display_price_amount)}, sekitar ${matchedService.duration_minutes} menit. Biaya final serta rincian termasuk/belum termasuk akan dijelaskan oleh dokter setelah pemeriksaan sebelum tindakan dimulai, tanpa biaya di muka.`,
      suggestedAction: {
        label: "Pilih Layanan & Jadwal",
        href: context.baseUrl
          ? `${baseHref}?service=${matchedService.id}`
          : `/${context.clinicSlug}/book?service=${matchedService.id}`,
      },
    };
  }

  // 7. Known dental treatments NOT yet in online menu (never invent price!)
  const outOfMenu = OUT_OF_MENU_TREATMENTS.find((entry) => entry.pattern.test(msg));
  if (outOfMenu) {
    const inCatalog = context.services.some((svc) => outOfMenu.pattern.test(svc.name.toLowerCase()));
    if (!inCatalog) {
      return {
        text: `Saat ini layanan ${outOfMenu.label} belum tercantum di menu booking online sehingga saya tidak dapat menyebutkan estimasi harganya. Silakan konsultasi terlebih dahulu atau tanyakan langsung ke admin manusia kami di ${clinicPhone} pada jam layanan.`,
        externalAction: {
          label: `Chat Admin ${clinicPhone}`,
          href: waUrl,
        },
      };
    }
  }

  // 8. Payment methods / insurance / BPJS / installments
  if (/(metode bayar|metode pembayaran|qris|kartu kredit|debit|transfer|cicilan|asuransi|bpjs|tunai|cash)/.test(msg)) {
    return {
      text: `Pembayaran dilakukan di klinik setelah pemeriksaan dan tindakan selesai (tanpa biaya di muka). Untuk konfirmasi metode pembayaran, cicilan, asuransi, atau BPJS, silakan hubungi admin resmi kami di ${clinicPhone}.`,
      externalAction: {
        label: `WhatsApp ${clinicPhone}`,
        href: waUrl,
      },
    };
  }

  // 9. General pricelist
  if (/(harga|biaya|tarif|berapa|pricelist|price|estimasi|bayar)/.test(msg)) {
    const lines = context.services.map(
      (s) =>
        `• ${s.name} (${s.duration_minutes} mnt): mulai ${formatRupiah(s.display_price_amount)}`
    );
    const listText =
      lines.length > 0
        ? lines.join("\n")
        : `Daftar harga sedang diperbarui. Silakan hubungi admin di ${clinicPhone}.`;

    return {
      text: `Berikut estimasi harga mulai layanan di ${context.clinicName}:\n${listText}\n\nCatatan: tidak ada biaya di muka; biaya final dijelaskan dokter setelah pemeriksaan.`,
      suggestedAction: {
        label: "Pilih Layanan & Lihat Jadwal",
        href: bookingUrl,
      },
    };
  }

  // 10. Doctors & schedule info
  if (/(dokter|drg|rehani|anisa|isbandiah|cindynissa|yanuar|spesialis|tim)/.test(msg)) {
    const docLines = context.doctors.map(
      (d) => `• ${d.full_name}${d.specialty ? ` — ${d.specialty}` : ""}`
    );
    const listText =
      docLines.length > 0
        ? docLines.join("\n")
        : `Informasi dokter sedang diperbarui. Silakan tanyakan admin di ${clinicPhone}.`;

    return {
      text: `Tim dokter di ${context.clinicName}:\n${listText}\n\nAnda dapat memilih dokter favorit atau memilih opsi “Semua dokter” di formulir booking untuk melihat slot tercepat.`,
      suggestedAction: {
        label: "Pilih Dokter & Jadwal",
        href: bookingUrl,
      },
    };
  }

  // 11. Facilities / kids-friendly (avoid matching unrelated requests like "pesan kopi luwak")
  if (
    !/(pesan|jual|beli|delivery|ojol|gojek|grab)/.test(msg) &&
    /(fasilitas|coffee lounge|kopi gratis|free coffee|mushola|ramah anak|kids[\s-]?friendly|\banak\b|balita|sandal indoor|lounge)/.test(
      msg
    )
  ) {
    return {
      text: `Fasilitas yang tersedia di ${context.clinicName} meliputi ruang tunggu dengan coffee lounge, mushola, sandal indoor, ruang perawatan modern, dan suasana ramah anak. Untuk pertanyaan aksesibilitas atau kebutuhan khusus anak, silakan hubungi admin di ${clinicPhone}.`,
      suggestedAction: {
        label: "Buat Janji Temu",
        href: bookingUrl,
      },
    };
  }

  // 12. Booking instructions
  if (/(booking|daftar|janji|reservasi|slot|antre|jadwal)/.test(msg)) {
    return {
      text: `Cara booking di ${context.clinicName}: pilih layanan, pilih dokter (atau “Semua dokter”), pilih tanggal dan jam tersedia, lalu isi nama dan nomor WhatsApp tanpa biaya di muka. Setelah dikonfirmasi, Anda akan mendapatkan kode booking untuk cek atau ubah jadwal di menu “Jadwal Saya”.`,
      suggestedAction: {
        label: "Mulai Booking Online",
        href: bookingUrl,
      },
    };
  }

  // 13. Out-of-scope fallback
  return {
    text: `Untuk pertanyaan tersebut, admin manusia kami bisa membantu lebih tepat. Silakan chat WhatsApp ${clinicPhone} pada jam layanan (${OPERATING_HOURS_SUMMARY}) ${AI_DISCLAIMER}`,
    suggestedAction: {
      label: "Pilih Jadwal Online",
      href: bookingUrl,
    },
    externalAction: {
      label: `WhatsApp ${clinicPhone}`,
      href: waUrl,
    },
  };
}
