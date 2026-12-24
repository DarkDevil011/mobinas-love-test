"use strict";

const $ = id => document.getElementById(id);
const viewIds = ["consent", "letter", "message", "listen", "final", "goodbye"];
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

// Bind directly to each control after the deferred script has loaded.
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

onClick("acceptConsent", () => show("letter"));
onClick("readLetter", () => show("message"));

onClick("sendMessage", () => {
  const input = $("messageInput");
  const message = input ? input.value.trim() : "";
  if (!message) {
    setStatus("messageStatus", "اول پیامت رو بنویس؛ یا اگر نمی‌خوای، گزینه‌ی پایین رو بزن.", true);
    return;
  }
  setStatus("messageStatus", "این نسخه امکان ارسال پیام به حسین رو نداره؛ متن فقط روی همین صفحه می‌مونه و با خروج پاک می‌شه. لطفاً اطلاعات خصوصی وارد نکن.", true);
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
  setStatus("finalStatus", "این انتخاب در نسخه‌ی GitHub Pages برای حسین ارسال نمی‌شه.");
}
