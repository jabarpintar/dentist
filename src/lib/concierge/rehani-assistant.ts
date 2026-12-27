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

function formatRupiah(amount: number | null): string {
  if (amount === null || Number.isNaN(amount)) return "Estimasi saat konsultasi";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function generateRehaniAssistantReply(
  rawMessage: string,
  context: ConciergeContext
): ConciergeReply {
  const msg = rawMessage.toLowerCase().trim();
  const bookingUrl = context.baseUrl
    ? `${context.baseUrl.replace(/\/$/, "")}/${context.clinicSlug}/book`
    : `/${context.clinicSlug}/book`;

  const clinicPhone = context.clinicPhone ?? "0811-1181-3052";
  const clinicAddress =
    context.clinicAddress ??
    "Jl. Bhayangkara No. 24A, Gunungpuyuh, Kota Sukabumi, Jawa Barat 43123";

  if (/(darurat|sakit banget|nyeri hebat|bengkak|urgent|emergency)/.test(msg)) {
    return {
      text: `Untuk keluhan sakit gigi mendesak atau bengkak, silakan hubungi langsung Admin Resmi kami di ${clinicPhone} agar tim kami dapat memprioritaskan penanganan Anda, atau cek slot tercepat hari ini secara online.`,
      suggestedAction: {
        label: "Cek Slot Tercepat Hari Ini",
        href: bookingUrl,
      },
    };
  }

  if (/(harga|biaya|tarif|berapa|pricelist|price|dp|bayar)/.test(msg)) {
    const lines = context.services
      .slice(0, 6)
      .map(
        (s) =>
          `• ${s.name} (${s.duration_minutes} mnt): ${formatRupiah(s.display_price_amount)}`
      );
    const listText =
      lines.length > 0
        ? lines.join("\n")
        : "• Konsultasi Menyeluruh: Rp 150.000\n• Scaling & Polishing: Rp 350.000\n• Teeth Whitening: Rp 1.800.000";

    return {
      text: `Berikut estimasi biaya transparan di ${context.clinicName}:\n${listText}\n\nCatatan: Kami tidak memungut biaya di muka — pembayaran dilakukan di klinik setelah pemeriksaan & tindakan selesai (tunai, QRIS, kartu debit/kredit).`,
      suggestedAction: {
        label: "Pilih Layanan & Lihat Jam",
        href: bookingUrl,
      },
    };
  }

  if (/(jam|buka|tutup|operasional|minggu|sabtu|hari)/.test(msg)) {
    return {
      text:
        "Rehani Dental Boutique buka setiap hari (7 hari seminggu):\n• Senin – Jumat: 08.00 – 19.30 WIB\n• Sabtu: 08.00 – 20.00 WIB\n• Minggu: 12.00 – 16.00 WIB\n\nAnda dapat mengunci slot jam pasti secara real-time 24/7 tanpa perlu menunggu antrean manual.",
      suggestedAction: {
        label: "Cek Slot Tersedia",
        href: bookingUrl,
      },
    };
  }

  if (/(dokter|drg|rehani|anisa|isbandiah|cindynissa|yanuar|spesialis)/.test(msg)) {
    const docLines = context.doctors
      .slice(0, 6)
      .map((d) => `• ${d.full_name}${d.specialty ? ` — ${d.specialty}` : ""}`);
    const listText =
      docLines.length > 0
        ? docLines.join("\n")
        : "• drg. Rehani Sempurnawati\n• drg. N. Isbandiah S.\n• drg. Cindynissa Tamara\n• drg. Yanuar Dwi Anggraini\n• drg. Anisa Safitri";

    return {
      text: `Tim dokter aktif di ${context.clinicName}:\n${listText}\n\nSemua dokter kami melayani dengan pendekatan lembut, informatif, dan ramah anak.`,
      suggestedAction: {
        label: "Pilih Dokter & Jadwal",
        href: bookingUrl,
      },
    };
  }

  if (/(alamat|lokasi|dimana|di mana|maps|rute|sukabumi|bhayangkara)/.test(msg)) {
    return {
      text: `Lokasi ${context.clinicName}:\n${clinicAddress}.\nTersedia area parkir nyaman dan ruang tunggu lounge ber-AC.`,
      suggestedAction: {
        label: "Jadwalkan Kunjungan",
        href: bookingUrl,
      },
      externalAction: {
        label: "Buka Google Maps",
        href: "https://maps.app.goo.gl/cnibyecztCWs2jS16",
      },
    };
  }

  if (/(fasilitas|kopi|coffee|mushola|anak|kids|sandal|nyaman)/.test(msg)) {
    return {
      text:
        "Di Rehani Dental Boutique, kenyamanan Anda adalah prioritas:\n• Complimentary coffee, minuman non-kopi, dan snack di lounge\n• Suasana hangat & ramah anak (Kids Friendly)\n• Mushola bersih lengkap dengan tempat wudhu\n• Sandal indoor khusus Rehani demi higienitas ruang klinik",
      suggestedAction: {
        label: "Buat Janji Temu",
        href: bookingUrl,
      },
    };
  }

  if (/(booking|daftar|janji|reservasi|slot|antre|jadwal)/.test(msg)) {
    return {
      text:
        "Booking di Rehani Dental Boutique cukup 30 detik:\n1. Pilih layanan & dokter pilihan\n2. Pilih tanggal & jam real-time yang tersedia\n3. Konfirmasi instan tanpa biaya di muka & tanpa antre manual.",
      suggestedAction: {
        label: "Mulai Booking Real-Time",
        href: bookingUrl,
      },
    };
  }

  return {
    text:
      "Halo! Selamat datang di Rehani Dental Boutique (Elegance, Care, and Sincerity). Saya siap membantu info estimasi biaya, jadwal buka Senin–Minggu, profil 5 dokter kami, lokasi Sukabumi, hingga booking slot real-time 24/7. Ada yang ingin Anda tanyakan?",
    suggestedAction: {
      label: "Cek Slot Real-Time",
      href: bookingUrl,
    },
  };
}
