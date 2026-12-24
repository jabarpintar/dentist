interface DoctorPortraitConfig {
  src: string;
  objectPosition: string;
}

const REHANI_DOCTOR_PORTRAITS: ReadonlyArray<{
  keyword: string;
  config: DoctorPortraitConfig;
}> = [
  {
    keyword: "rehani",
    config: { src: "/images/rehani/doctors/drg-rehani.jpg", objectPosition: "object-[50%_14%]" },
  },
  {
    keyword: "isbandiah",
    config: { src: "/images/rehani/doctors/drg-isbandiah.jpg", objectPosition: "object-[50%_18%]" },
  },
  {
    keyword: "cindynissa",
    config: { src: "/images/rehani/doctors/drg-cindynissa.jpg", objectPosition: "object-[50%_20%]" },
  },
  {
    keyword: "yanuar",
    config: { src: "/images/rehani/doctors/drg-yanuar.jpg", objectPosition: "object-[46%_26%]" },
  },
  {
    keyword: "anisa",
    config: { src: "/images/rehani/doctors/drg-anisa.jpg", objectPosition: "object-[52%_24%]" },
  },
];

export function getRehaniDoctorPortrait(fullName: string): DoctorPortraitConfig | null {
  const normalized = fullName.toLowerCase();
  const match = REHANI_DOCTOR_PORTRAITS.find((entry) => normalized.includes(entry.keyword));
  return match ? match.config : null;
}
