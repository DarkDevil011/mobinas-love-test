"use strict";

const $ = id => document.getElementById(id);
const viewIds = ["consent", "letter", "message", "listen", "final"];
let busy = false;
let finalSubmitted = false;

function show(id) {
  const target = $(id);
  if (!target || !viewIds.includes(id)) return false;

  viewIds.forEach(view => {
    const section = $(view);
    if (!section) return;
    const active = view === id;
    section.classList.toggle("hidden", !active);
    section.setAttribute("aria-hidden", String(!active));
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
  return true;
}

function setStatus(id, text, isError = false) {
  const node = $(id);
  if (!node) return;
  node.textContent = text;
  node.classList.toggle("status-error", isError);
}

// Delegated click handling keeps the transition working even if button markup changes.
document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;

  switch (button.id) {
    case "acceptConsent":
      show("letter");
      break;

    case "readLetter":
      event.preventDefault();
      show("message");
      break;

    case "sendMessage": {
      const input = $("messageInput");
      const message = input ? input.value.trim() : "";
      if (!message) {
        setStatus("messageStatus", "اول پیامت رو بنویس؛ یا اگر نمی‌خوای، گزینه‌ی پایین رو بزن.", true);
        return;
      }
      setStatus("messageStatus", "این نسخه فقط روی GitHub Pages میزبانی می‌شه و امکان ارسال پیام به حسین رو نداره. لطفاً اطلاعات خصوصی وارد نکن.", true);
      break;
    }

    case "skipMessage":
      if (!busy) show("listen");
      break;

    case "continueToChoice":
      show("final");
      break;

    case "yesBtn":
      submitFinal("yes");
      break;

    case "noBtn":
      submitFinal("no");
      break;
  }
});

function submitFinal(choice) {
  if (busy || finalSubmitted) return;
  finalSubmitted = true;
  busy = true;

  const yes = $("yesBtn");
  const no = $("noBtn");
  if (yes) yes.disabled = true;
  if (no) no.disabled = true;

  const response = $("responseBox");
  if (response) {
    response.textContent = choice === "yes"
      ? "ممنون که بهم فرصت دادی. امیدوارم بتونم با رفتارم اعتمادت رو دوباره به دست بیارم. ❤️"
      : "ممنون که صادقانه گفتی. به تصمیمت احترام می‌ذارم و برات آرامش و اتفاق‌های خوب آرزو می‌کنم. 🤍";
    response.classList.remove("hidden");
  }

  setStatus("finalStatus", "این انتخاب در نسخه‌ی GitHub Pages برای حسین ارسال نمی‌شه.");
  busy = false;
}
