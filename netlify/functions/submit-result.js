"use strict";

const json = (statusCode, body) => ({
  statusCode,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  },
  body: JSON.stringify(body)
});

const escapeHtml = value => String(value ?? "")
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&#39;");

exports.handler = async event => {
  if (event.httpMethod !== "POST") return json(405, { error: "Method not allowed" });

  if (!event.body || event.body.length > 12000) {
    return json(413, { error: "درخواست بیش از حد بزرگ است." });
  }

  let data;
  try {
    data = JSON.parse(event.body);
  } catch {
    return json(400, { error: "اطلاعات ارسالی معتبر نیست." });
  }

  if (!data || data.consent !== true) {
    return json(403, { error: "برای ارسال اطلاعات، موافقت روشن لازم است." });
  }

  const allowedTypes = ["visit", "read", "message", "final"];
  if (!allowedTypes.includes(data.type)) {
    return json(400, { error: "نوع رویداد معتبر نیست." });
  }

  if (data.type === "message") {
    if (typeof data.message !== "string" || !data.message.trim() || data.message.length > 1500) {
      return json(400, { error: "متن پیام خالی یا بیش از حد طولانی است." });
    }
  }

  if (data.type === "final" && !["yes", "no"].includes(data.choice)) {
    return json(400, { error: "انتخاب نهایی معتبر نیست." });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    console.error("Telegram environment variables are missing");
    return json(500, { error: "تنظیمات ارسال پیام در سرور کامل نیست." });
  }

  const time = new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Tehran"
  }).format(new Date());

  let lines;
  switch (data.type) {
    case "visit":
      lines = ["🌷 <b>بازدید جدید از سایت مبینا</b>", "مبینا با ارسال رویدادهای سایت موافقت کرد."];
      break;
    case "read":
      lines = ["📖 <b>نامه خوانده شد</b>", "مبینا دکمه «نامه‌ات رو خوندم» را زد."];
      break;
    case "message":
      lines = ["💌 <b>پیام جدید مبینا</b>", escapeHtml(data.message.trim())];
      break;
    case "final":
      lines = [
        "💗 <b>پاسخ نهایی مبینا</b>",
        data.choice === "yes" ? "آره، یک فرصت دوباره ❤️" : "نه، نمی‌خوام 🤍"
      ];
      break;
  }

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
      return json(502, { error: "ارسال پیام به تلگرام ناموفق بود." });
    }

    return json(200, { ok: true });
  } catch (error) {
    console.error("Telegram connection failed:", error.message);
    return json(502, { error: "ارتباط با تلگرام برقرار نشد." });
  }
};
