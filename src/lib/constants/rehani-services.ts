export interface RehaniServicePresentation {
  editorialNum: string;
  category: string;
  imageSrc: string;
  imageAlt: string;
  order: number;
}

const SERVICE_PRESENTATION_RULES: ReadonlyArray<{
  keyword: string;
  config: RehaniServicePresentation;
}> = [
  {
    keyword: "konsultasi",
    config: {
      editorialNum: "01",
      category: "Konsultasi",
      imageSrc: "/images/rehani/services/01-konsultasi.jpg",
      imageAlt:
        "Ilustrasi sesi konsultasi gigi yang tenang antara dokter dan pasien di ruang perawatan hangat",
      order: 1,
    },
  },
  {
    keyword: "behel",
    config: {
      editorialNum: "02",
      category: "Ortodonti",
      imageSrc: "/images/rehani/services/02-behel.jpg",
      imageAlt: "Ilustrasi senyum estetik dengan perawatan behel bernuansa hangat",
      order: 2,
    },
  },
  {
    keyword: "cabut",
    config: {
      editorialNum: "03",
      category: "Pencabutan",
      imageSrc: "/images/rehani/services/03-pencabutan.jpg",
      imageAlt:
        "Ilustrasi pendampingan kunjungan dokter gigi yang ramah anak dan menenangkan",
      order: 3,
    },
  },
  {
    keyword: "scaling",
    config: {
      editorialNum: "04",
      category: "Preventif",
      imageSrc: "/images/rehani/services/04-scaling.jpg",
      imageAlt:
        "Ilustrasi instrumen perawatan gigi yang bersih dan tertata minimalis di ruang steril",
      order: 4,
    },
  },
  {
    keyword: "whitening",
    config: {
      editorialNum: "05",
      category: "Estetika",
      imageSrc: "/images/rehani/services/05-whitening.jpg",
      imageAlt: "Ilustrasi senyum cerah alami untuk layanan whitening dan restorasi estetik",
      order: 5,
    },
  },
];

export function getRehaniServicePresentation(
  serviceName: string,
  fallbackIndex: number
): RehaniServicePresentation {
  const normalized = serviceName.toLowerCase();
  const matched = SERVICE_PRESENTATION_RULES.find((entry) => normalized.includes(entry.keyword));
  if (matched) {
    return matched.config;
  }

  return {
    editorialNum: String(fallbackIndex + 1).padStart(2, "0"),
    category: "Perawatan",
    imageSrc: "/images/rehani/services/01-konsultasi.jpg",
    imageAlt: `Ilustrasi perawatan ${serviceName}`,
    order: 100 + fallbackIndex,
  };
}
