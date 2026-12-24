import type * as React from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import {
  getActiveClinicContext,
  listUserClinics,
  requireAuthenticatedUser,
} from "@/lib/auth/session";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireAuthenticatedUser();
  const [context, clinics] = await Promise.all([getActiveClinicContext(), listUserClinics()]);

  if (!context) {
    redirect("/onboarding");
  }

  return (
    <DashboardShell context={context} clinics={clinics}>
      {children}
    </DashboardShell>
  );
}
