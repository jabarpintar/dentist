import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingForm } from "@/features/clinics/components/OnboardingForm";
import { getActiveClinicContext, requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Buat Cabang Klinik",
};

interface OnboardingPageProps {
  searchParams: Promise<{ new?: string }>;
}

export default async function OnboardingPage({ searchParams }: OnboardingPageProps) {
  await requireAuthenticatedUser();
  const context = await getActiveClinicContext();
  const params = await searchParams;

  const isCreatingAdditionalBranch = params.new === "1" && context?.role === "clinic_admin";

  if (context && !isCreatingAdditionalBranch) {
    redirect("/dashboard");
  }

  return <OnboardingForm />;
}
