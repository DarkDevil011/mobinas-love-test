"use strict";

const $ = id => document.getElementById(id);
const viewIds = ["consent", "letter", "message", "listen", "final", "goodbye"];
const TELEGRAM_ENDPOINT = "https://bos-beht.netlify.app/.netlify/functions/submit-result";
let finalSubmitted = false;
let optedIn = false;
let visitNoticeWarning = "";

function show(id) {
  if (!viewIds.includes(id) || !$(id)) return;
  viewIds.forEach(view => {
    const section = $(view);
    if (!section) return;
    const active = view === id;
    section.classList.toggle("hidden", !active);
    section.setAttribute("aria-hidden", String(!active));
  });
  window.scrollTo({ top: 0, behavior: "auto" });
}

function setStatus(id, message, isError = false) {
  const node = $(id);
  if (!node) return;
  node.textContent = message;
  node.classList.toggle("status-error", isError);
}

async function sendTelegramEvent(type, extra = {}) {
  const response = await fetch(TELEGRAM_ENDPOINT, {
    method: "POST",
    mode: "cors",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ consent: true, type, ...extra })
  });

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("پاسخ سرور قابل خواندن نبود.");
  }

  if (!response.ok || !result || result.ok !== true) {
    throw new Error(result && result.error ? result.error : "ارسال به تلگرام ناموفق بود.");
  }
  return result;
}

function onClick(id, handler) {
  const button = $(id);
  if (!button) {
    console.error("Missing button:", id);
    return;
  }
  button.addEventListener("click", event => {
    event.preventDefault();
    handler(event);
  });
}

onClick("acceptConsent", async () => {
  const accept = $("acceptConsent");
  const decline = $("continueWithoutTracking");
  if (accept.disabled) return;
  optedIn = true;
  accept.disabled = true;
  if (decline) decline.disabled = true;
  setStatus("consentStatus", "در حال ثبت اعلان ورود…");
  try {
    await sendTelegramEvent("visit");
    show("letter");
  } catch (error) {
    optedIn = false;
    if (decline) decline.disabled = false;
    accept.disabled = false;
    setStatus("consentStatus", "اعلان ورود ارسال نشد. می‌تونی دوباره تلاش کنی یا بدون ارسال اعلان نامه رو بخونی. " + error.message, true);
  }
});

onClick("continueWithoutTracking", () => {
  optedIn = false;
  show("letter");
});

onClick("readLetter", () => {
  if (visitNoticeWarning) setStatus("messageStatus", visitNoticeWarning, true);
  show("message");
});

onClick("sendMessage", async () => {
  const input = $("messageInput");
  const button = $("sendMessage");
  const message = input ? input.value.trim() : "";

  if (!message) {
    setStatus("messageStatus", "اول پیامت رو بنویس؛ یا اگر نمی‌خوای، گزینه‌ی پایین رو بزن.", true);
    return;
  }
  if (!optedIn) {
    setStatus("messageStatus", "برای فرستادن پیام به تلگرام، لازمه در صفحه‌ی اول با ارسال اعلان و پیام موافقت کنی. می‌تونی بدون موافقت هم فقط نامه رو بخونی.", true);
    return;
  }
  if (button.disabled) return;

  button.disabled = true;
  setStatus("messageStatus", "در حال فرستادن پیامت به تلگرام…");
  try {
    await sendTelegramEvent("message", { message });
    if (input) input.value = "";
    setStatus("messageStatus", "پیامت با موفقیت به تلگرام حسین فرستاده شد. ممنون که حرف دلت رو نوشتی. 🤍");
  } catch (error) {
    setStatus("messageStatus", "پیامت ارسال نشد؛ متن هنوز اینجاست و می‌تونی دوباره تلاش کنی. " + error.message, true);
  } finally {
    button.disabled = false;
  }
});

onClick("skipMessage", () => show("listen"));
onClick("continueToChoice", () => show("final"));
onClick("yesBtn", () => submitFinal("yes"));
onClick("noBtn", () => submitFinal("no"));

function submitFinal(choice) {
  if (finalSubmitted) return;
  finalSubmitted = true;

  const yes = $("yesBtn");
  const no = $("noBtn");
  if (yes) yes.disabled = true;
  if (no) no.disabled = true;

  if (choice === "no") {
    document.body.classList.add("goodbye-mode");
    const theme = document.querySelector('meta[name="theme-color"]');
    if (theme) theme.setAttribute("content", "#000000");
    show("goodbye");
    return;
  }

  const response = $("responseBox");
  if (response) {
    response.textContent = "ممنون که بهم فرصت دادی. امیدوارم بتونم با رفتارم اعتمادت رو دوباره به دست بیارم. ❤️";
    response.classList.remove("hidden");
  }
  setStatus("finalStatus", "انتخاب نهایی‌ات به تلگرام فرستاده نمی‌شه.");
}
