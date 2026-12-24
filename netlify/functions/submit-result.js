"use strict";

const ALLOWED_ORIGIN = "https://darkdevil011.github.io";

const json = (statusCode, body, origin = "") => {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin"
  };
  if (origin === ALLOWED_ORIGIN) {
    headers["Access-Control-Allow-Origin"] = ALLOWED_ORIGIN;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
    headers["Access-Control-Max-Age"] = "600";
  }
  return { statusCode, headers, body: JSON.stringify(body) };
};

const escapeHtml = value => String(value ?? "")
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&#39;");

exports.handler = async event => {
  const origin = event.headers && (event.headers.origin || event.headers.Origin);

  if (origin !== ALLOWED_ORIGIN) {
    return json(403, { error: "مبدأ درخواست مجاز نیست." });
  }

  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 204,
      headers: {
        "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "600",
        "Vary": "Origin",
        "Cache-Control": "no-store"
      },
      body: ""
    };
  }

  if (event.httpMethod !== "POST") {
    return json(405, { error: "Method not allowed" }, origin);
  }

  if (!event.body || event.body.length > 12000) {
    return json(413, { error: "درخواست بیش از حد بزرگ است." }, origin);
  }

  let data;
  try {
    data = JSON.parse(event.body);
  } catch {
    return json(400, { error: "اطلاعات ارسالی معتبر نیست." }, origin);
  }

  if (!data || data.consent !== true) {
    return json(403, { error: "برای ارسال اطلاعات، موافقت روشن لازم است." }, origin);
  }

  if (!["visit", "message"].includes(data.type)) {
    return json(400, { error: "نوع رویداد معتبر نیست." }, origin);
  }

  if (data.type === "message") {
    if (typeof data.message !== "string" || !data.message.trim() || data.message.length > 1500) {
      return json(400, { error: "متن پیام خالی یا بیش از حد طولانی است." }, origin);
    }
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.error("Telegram environment variables are missing");
    return json(500, { error: "تنظیمات ارسال پیام در سرور کامل نیست." }, origin);
  }

  const time = new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Tehran"
  }).format(new Date());

  const lines = data.type === "visit"
    ? [
        "🌷 <b>مبینا اومد</b>",
        "یک بازدیدکننده با انتخاب گزینه‌ی موافقت، اعلان ورود را فعال کرد؛ هویت بازدیدکننده تأیید نشده است."
      ]
    : [
        "💌 <b>پیام جدید مبینا</b>",
        escapeHtml(data.message.trim())
      ];

  lines.push("", "🕒 " + escapeHtml(time));

  try {
    const response = await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join("\n"),
        parse_mode: "HTML",
        disable_web_page_preview: true
      })
    });

    const result = await response.json().catch(() => null);
    if (!response.ok || !result || !result.ok) {
      console.error("Telegram delivery failed with status", response.status);
      return json(502, { error: "ارسال پیام به تلگرام ناموفق بود." }, origin);
    }

    return json(200, { ok: true }, origin);
  } catch (error) {
    console.error("Telegram connection failed:", error.message);
    return json(502, { error: "ارتباط با تلگرام برقرار نشد." }, origin);
  }
};
