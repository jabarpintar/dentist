import "server-only";

export interface FonnteSendInput {
  target: string;
  message: string;
  countryCode?: string;
}

export interface FonnteSendResult {
  ok: boolean;
  reason?: string;
}

const FONNTE_SEND_URL = "https://api.fonnte.com/send";

export function isFonnteConfigured(): boolean {
  return Boolean(process.env.FONNTE_TOKEN && process.env.FONNTE_TOKEN.trim().length > 0);
}

export async function sendFonnteMessage(input: FonnteSendInput): Promise<FonnteSendResult> {
  const token = process.env.FONNTE_TOKEN?.trim();
  if (!token) {
    return { ok: false, reason: "FONNTE_NOT_CONFIGURED" };
  }

  const formData = new FormData();
  formData.append("target", input.target);
  formData.append("message", input.message);
  formData.append("countryCode", input.countryCode ?? "62");

  try {
    const response = await fetch(FONNTE_SEND_URL, {
      method: "POST",
      headers: {
        Authorization: token,
      },
      body: formData,
      cache: "no-store",
    });

    if (!response.ok) {
      return { ok: false, reason: `HTTP_${response.status}` };
    }

    const payload = (await response.json()) as { status?: boolean; reason?: string };
    if (!payload.status) {
      return { ok: false, reason: payload.reason ?? "FONNTE_REJECTED" };
    }

    return { ok: true };
  } catch {
    return { ok: false, reason: "NETWORK_ERROR" };
  }
}
