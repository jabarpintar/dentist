import { NextResponse } from "next/server";
import { z } from "zod";
import { getPublicClinicCatalog } from "@/features/booking/queries/booking-queries";
import { generateRehaniAssistantReply } from "@/lib/concierge/rehani-assistant";
import { isFonnteConfigured, sendFonnteMessage } from "@/lib/whatsapp/fonnte";

const fonnteWebhookSchema = z.object({
  sender: z.string().min(5).max(64),
  message: z.string().min(1).max(2000),
  name: z.string().optional(),
  device: z.string().optional(),
});

const DEFAULT_CLINIC_SLUG = "rehani-dental-boutique";

export async function GET() {
  return NextResponse.json({
    ok: true,
    provider: "fonnte",
    configured: isFonnteConfigured(),
  });
}

export async function POST(request: Request) {
  const expectedSecret = process.env.FONNTE_WEBHOOK_SECRET?.trim();
  if (expectedSecret) {
    const url = new URL(request.url);
    const providedSecret =
      request.headers.get("x-fonnte-webhook-secret") ?? url.searchParams.get("secret");
    if (providedSecret !== expectedSecret) {
      return NextResponse.json({ ok: false, error: "UNAUTHORIZED" }, { status: 401 });
    }
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = fonnteWebhookSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const { sender, message } = parsed.data;

  // Never auto-reply to WhatsApp group chats.
  if (sender.endsWith("@g.us")) {
    return NextResponse.json({ ok: true, replied: false, reason: "GROUP_IGNORED" });
  }

  const catalog = await getPublicClinicCatalog(DEFAULT_CLINIC_SLUG);
  const requestOrigin = new URL(request.url).origin;

  const reply = generateRehaniAssistantReply(message, {
    clinicName: "Rehani Dental Boutique",
    clinicSlug: DEFAULT_CLINIC_SLUG,
    baseUrl: requestOrigin,
    services: catalog?.services ?? [],
    doctors: catalog?.doctors ?? [],
  });

  const outboundText = reply.suggestedAction
    ? `${reply.text}\n\n🔗 ${reply.suggestedAction.label}:\n${reply.suggestedAction.href}`
    : reply.text;

  const sendResult = await sendFonnteMessage({
    target: sender,
    message: outboundText,
  });

  return NextResponse.json({
    ok: true,
    replied: sendResult.ok,
    reason: sendResult.reason,
  });
}
