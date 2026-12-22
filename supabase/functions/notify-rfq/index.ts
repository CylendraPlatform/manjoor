import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const TELEGRAM_BOT_TOKEN = Deno.env.get("TELEGRAM_BOT_TOKEN");
const TELEGRAM_CHAT_ID = Deno.env.get("TELEGRAM_CHAT_ID");

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface RfqNotificationPayload {
  reference?: string;
  modelCount?: number;
  totalPieces?: number;
  governorate?: string;
  source?: string;
}

const escapeMarkdown = (value: string) => value.replace(/[_*`[\]]/g, "\\$&");

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  try {
    const body = (await req.json()) as RfqNotificationPayload;
    const reference =
      typeof body.reference === "string" && /^MJ-RFQ-\d{6}$/.test(body.reference)
        ? body.reference
        : "UNKNOWN";
    const modelCount = typeof body.modelCount === "number" && Number.isFinite(body.modelCount) ? body.modelCount : 0;
    const totalPieces = typeof body.totalPieces === "number" && Number.isFinite(body.totalPieces) ? body.totalPieces : 0;
    const governorate =
      typeof body.governorate === "string" && body.governorate.trim().length > 0
        ? escapeMarkdown(body.governorate.trim().slice(0, 60))
        : "غير محددة";

    // Privacy-safe summary: no customer name or phone in notification/logs.
    const message = [
      `🔔 *طلب عرض سعر جديد:* ${escapeMarkdown(reference)}`,
      `📦 *عدد الموديلات:* ${modelCount}`,
      `🔢 *مجموع القطع:* ${totalPieces}`,
      `📍 *المحافظة:* ${governorate}`,
      `ℹ️ راجع التفاصيل الكاملة داخل لوحة إدارة منجور.`,
    ].join("\n");

    if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
      const tgRes = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: TELEGRAM_CHAT_ID,
          text: message,
          parse_mode: "Markdown",
        }),
      });
      if (!tgRes.ok) {
        return new Response(JSON.stringify({ success: false, error: `telegram HTTP ${tgRes.status}` }), {
          status: 502,
          headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
        });
      }
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";
    return new Response(JSON.stringify({ success: false, error: message }), {
      status: 500,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  }
});
