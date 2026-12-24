"use strict";

const $ = id => document.getElementById(id);
const viewIds = ["consent", "letter", "message", "listen", "final"];
let reportingAllowed = false;
let busy = false;
let finalSubmitted = false;

function show(id) {
  viewIds.forEach(view => $(view).classList.toggle("hidden", view !== id));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function setStatus(id, text, isError = false) {
  const node = $(id);
  node.textContent = text;
  node.classList.toggle("status-error", isError);
}

async function sendEvent(type, extra = {}) {
  if (!reportingAllowed) return { ok: false, skipped: true };
  try {
    const response = await fetch("/.netlify/functions/submit-result", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consent: true, type, ...extra })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) throw new Error(data.error || "ارسال انجام نشد");
    return { ok: true };
  } catch (error) {
    console.error("Event delivery failed:", error.message);
    return { ok: false, error };
  }
}

$("acceptConsent").addEventListener("click", async () => {
  if (busy) return;
  busy = true;
  reportingAllowed = true;
  $("acceptConsent").disabled = true;
  $("declineConsent").disabled = true;
  const result = await sendEvent("visit");
  if (!result.ok) {
    // The visitor may still read the letter; no success is claimed.
    $("letter").dataset.deliveryWarning = "true";
  }
  show("letter");
  busy = false;
});

$("declineConsent").addEventListener("click", () => {
  reportingAllowed = false;
  show("letter");
});

$("readLetter").addEventListener("click", async () => {
  $("readLetter").disabled = true;
  if (reportingAllowed) {
    const result = await sendEvent("read");
    if (!result.ok) $("letter").dataset.deliveryWarning = "true";
  }
  show("message");
});

$("sendMessage").addEventListener("click", async () => {
  if (busy) return;
  const message = $("messageInput").value.trim();
  if (!message) {
    setStatus("messageStatus", "اول پیامت رو بنویس؛ یا اگر نمی‌خوای، گزینه‌ی پایین رو بزن.", true);
    return;
  }
  if (!reportingAllowed) {
    setStatus("messageStatus", "برای ارسال پیام باید در ابتدای سایت با ارسال اطلاعات موافقت کرده باشی.", true);
    return;
  }
  busy = true;
  $("sendMessage").disabled = true;
  $("skipMessage").disabled = true;
  setStatus("messageStatus", "در حال ارسال پیام…");
  const result = await sendEvent("message", { message });
  if (result.ok) {
    setStatus("messageStatus", "پیامت برای حسین ارسال شد. ❤️");
    show("listen");
  } else {
    setStatus("messageStatus", "ارسال پیام انجام نشد. اتصال رو بررسی کن و دوباره تلاش کن.", true);
    $("sendMessage").disabled = false;
    $("skipMessage").disabled = false;
  }
  busy = false;
});

$("skipMessage").addEventListener("click", () => {
  if (busy) return;
  show("listen");
});

$("continueToChoice").addEventListener("click", () => show("final"));

async function submitFinal(choice) {
  if (busy || finalSubmitted) return;
  finalSubmitted = true;
  busy = true;
  $("yesBtn").disabled = true;
  $("noBtn").disabled = true;

  $("responseBox").textContent = choice === "yes"
    ? "ممنون که بهم فرصت دادی. امیدوارم بتونم با رفتارم اعتمادت رو دوباره به دست بیارم. ❤️"
    : "ممنون که صادقانه گفتی. به تصمیمت احترام می‌ذارم و برات آرامش و اتفاق‌های خوب آرزو می‌کنم. 🤍";
  $("responseBox").classList.remove("hidden");

  if (!reportingAllowed) {
    setStatus("finalStatus", "این انتخاب ارسال نشد، چون در ابتدای سایت با ارسال اطلاعات موافقت نکردی.");
    busy = false;
    return;
  }

  setStatus("finalStatus", "در حال ارسال انتخابت…");
  const result = await sendEvent("final", { choice });
  if (result.ok) {
    setStatus("finalStatus", "انتخابت برای حسین ارسال شد. ❤️");
  } else {
    setStatus("finalStatus", "ارسال انتخاب انجام نشد. لطفاً اتصال رو بررسی کن.");
    finalSubmitted = false;
    $("yesBtn").disabled = false;
    $("noBtn").disabled = false;
  }
  busy = false;
}

$("yesBtn").addEventListener("click", () => submitFinal("yes"));
$("noBtn").addEventListener("click", () => submitFinal("no"));
