"use strict";

const $ = id => document.getElementById(id);
const viewIds = ["consent", "letter", "message", "listen", "final"];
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

$("acceptConsent").addEventListener("click", () => show("letter"));
$("declineConsent").addEventListener("click", () => show("letter"));

$("readLetter").addEventListener("click", () => {
  $("readLetter").disabled = true;
  show("message");
});

$("sendMessage").addEventListener("click", () => {
  const message = $("messageInput").value.trim();
  if (!message) {
    setStatus("messageStatus", "اول پیامت رو بنویس؛ یا اگر نمی‌خوای، گزینه‌ی پایین رو بزن.", true);
    return;
  }
  setStatus("messageStatus", "این نسخه فقط روی GitHub Pages میزبانی می‌شه و امکان ارسال پیام به حسین رو نداره. لطفاً اطلاعات خصوصی وارد نکن.", true);
});

$("skipMessage").addEventListener("click", () => {
  if (!busy) show("listen");
});

$("continueToChoice").addEventListener("click", () => show("final"));

function submitFinal(choice) {
  if (busy || finalSubmitted) return;
  finalSubmitted = true;
  busy = true;
  $("yesBtn").disabled = true;
  $("noBtn").disabled = true;

  $("responseBox").textContent = choice === "yes"
    ? "ممنون که بهم فرصت دادی. امیدوارم بتونم با رفتارم اعتمادت رو دوباره به دست بیارم. ❤️"
    : "ممنون که صادقانه گفتی. به تصمیمت احترام می‌ذارم و برات آرامش و اتفاق‌های خوب آرزو می‌کنم. 🤍";
  $("responseBox").classList.remove("hidden");
  setStatus("finalStatus", "این انتخاب در نسخه‌ی GitHub Pages برای حسین ارسال نمی‌شه.");
  busy = false;
}

$("yesBtn").addEventListener("click", () => submitFinal("yes"));
$("noBtn").addEventListener("click", () => submitFinal("no"));
