const ALLOWED_ORIGIN = "https://darkdevil011.github.io";
const MAX_MESSAGE_LENGTH = 1500;

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {status, headers: {
    "Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",
    "Access-Control-Allow-Origin":origin || ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods":"POST, OPTIONS",
    "Access-Control-Allow-Headers":"Content-Type","Vary":"Origin"
  }});
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin");
    if (origin !== ALLOWED_ORIGIN) return json({ok:false,error:"Origin مجاز نیست."},403,ALLOWED_ORIGIN);
    if (request.method === "OPTIONS") return new Response(null,{status:204,headers:{
      "Access-Control-Allow-Origin":ALLOWED_ORIGIN,"Access-Control-Allow-Methods":"POST, OPTIONS",
      "Access-Control-Allow-Headers":"Content-Type","Access-Control-Max-Age":"86400","Vary":"Origin"
    }});
    if (request.method !== "POST") return json({ok:false,error:"Method not allowed."},405,ALLOWED_ORIGIN);
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return json({ok:false,error:"تنظیمات ارسال پیام هنوز کامل نشده است."},503,ALLOWED_ORIGIN);
    if (!(request.headers.get("Content-Type")||"").toLowerCase().includes("application/json"))
      return json({ok:false,error:"فرمت درخواست معتبر نیست."},415,ALLOWED_ORIGIN);

    let payload;
    try {
      const raw=await request.text();
      if(raw.length>12000)return json({ok:false,error:"درخواست بیش از حد بزرگ است."},413,ALLOWED_ORIGIN);
      payload=JSON.parse(raw);
    } catch {
      return json({ok:false,error:"متن درخواست معتبر نیست."},400,ALLOWED_ORIGIN);
    }

    if (!payload || payload.consent !== true) {
      return json({ok:false,error:"درخواست معتبر نیست."},400,ALLOWED_ORIGIN);
    }

    let text;
    if (payload.type === "message" && typeof payload.message === "string" && payload.message.trim() && payload.message.length <= MAX_MESSAGE_LENGTH) {
      text = "💌 پیام جدید از سایت مبینا:\n\n" + escapeHtml(payload.message);
    } else if (payload.type === "final_choice" && (payload.choice === "yes" || payload.choice === "no")) {
      text = payload.choice === "yes"
        ? "❤️ مبینا به حسین فرصت دوباره داد."
        : "🤍 مبینا گفت که فرصت دوباره نمی‌دهد.";
    } else {
      return json({ok:false,error:"پیام یا انتخاب معتبر نیست."},400,ALLOWED_ORIGIN);
    }

    let telegramResponse;
    try {
      telegramResponse=await fetch("https://api.telegram.org/bot"+env.TELEGRAM_BOT_TOKEN+"/sendMessage",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({chat_id:env.TELEGRAM_CHAT_ID,text,parse_mode:"HTML",disable_web_page_preview:true})
      });
    } catch {
      return json({ok:false,error:"ارتباط با تلگرام برقرار نشد؛ دوباره تلاش کن."},502,ALLOWED_ORIGIN);
    }

    let telegramResult;
    try { telegramResult=await telegramResponse.json(); }
    catch { return json({ok:false,error:"پاسخ تلگرام قابل خواندن نبود."},502,ALLOWED_ORIGIN); }

    if(!telegramResponse.ok || telegramResult.ok!==true)
      return json({ok:false,error:"تلگرام پیام را نپذیرفت؛ تنظیمات ربات را بررسی کن."},502,ALLOWED_ORIGIN);

    return json({ok:true},200,ALLOWED_ORIGIN);
  }
};
