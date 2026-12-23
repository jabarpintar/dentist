import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingForm } from "@/features/clinics/components/OnboardingForm";
import { getActiveClinicContext, requireAuthenticatedUser } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Set up clinic",
};

export default async function OnboardingPage() {
  await requireAuthenticatedUser();
  const context = await getActiveClinicContext();

  if (context) {
    redirect("/dashboard");
  }

  return <OnboardingForm />;
}
