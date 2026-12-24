"use strict";

const $ = id => document.getElementById(id);
const viewIds = ["letter", "message", "listen", "final", "goodbye"];
const TELEGRAM_ENDPOINT = "https://mobina-telegram.darkdevil011.workers.dev";
let finalSubmitted = false;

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

onClick("readLetter", () => show("message"));

onClick("sendMessage", async () => {
  const input = $("messageInput");
  const button = $("sendMessage");
  const message = input ? input.value : "";

  if (!message.trim()) {
    setStatus("messageStatus", "اول پیامت رو بنویس؛ یا اگر نمی‌خوای، گزینه‌ی پایین رو بزن.", true);
    return;
  }
  if (button.disabled) return;

  button.disabled = true;
  setStatus("messageStatus", "در حال فرستادن پیامت به تلگرام…");
  try {
    await sendTelegramEvent("message", { message });
    if (input) input.value = "";
    setStatus("messageStatus", "پیامت با موفقیت به تلگرام حسین فرستاده شد. ممنون که حرف دلت رو نوشتی. 🤍");
    window.setTimeout(() => show("listen"), 1400);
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

async function submitFinal(choice) {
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
  } else {
    const response = $("responseBox");
    if (response) {
      response.textContent = "ممنون که بهم فرصت دادی. امیدوارم بتونم با رفتارم اعتمادت رو دوباره به دست بیارم. ❤️";
      response.classList.remove("hidden");
    }
    setStatus("finalStatus", "در حال ثبت انتخابت…");
  }

  try {
    await sendTelegramEvent("final_choice", { choice });
    if (choice === "yes") setStatus("finalStatus", "انتخابت با موفقیت به حسین اطلاع داده شد. 🤍");
  } catch (error) {
    console.error("Final choice notification failed:", error);
    if (choice === "yes") setStatus("finalStatus", "ثبت انتخاب در تلگرام انجام نشد. لطفاً بعداً دوباره تلاش کن.", true);
  }
}

show("letter");
