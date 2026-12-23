import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AcceptInvitationCard } from "@/features/staff/components/AcceptInvitationCard";
import { getClinicInvitationPreview } from "@/features/staff/queries/staff-queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Clinic Invitation",
};

export default async function AcceptInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const supabase = await createSupabaseServerClient();

  const [preview, userRes] = await Promise.all([
    getClinicInvitationPreview(token),
    supabase.auth.getUser(),
  ]);

  if (!preview) {
    notFound();
  }

  return (
    <AcceptInvitationCard
      token={token}
      preview={preview}
      signedInEmail={userRes.data.user?.email ?? null}
    />
  );
}
