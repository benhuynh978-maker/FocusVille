/* ============================================================
   netlify/functions/chat.js  — Proxy giấu GROQ_API_KEY
   Front-end gọi POST /api/chat với { messages }; hàm này gắn key
   (lấy từ biến môi trường) rồi chuyển tiếp sang Groq.
   KEY KHÔNG BAO GIỜ ra front-end.
   ============================================================ */

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
// llama-3.3-70b-versatile bị Groq khai tử khỏi tier free/developer (16/8/2026).
// openai/gpt-oss-120b là model thay thế chính thức Groq khuyến nghị.
const MODEL = "openai/gpt-oss-120b";

exports.handler = async (event) => {
  // Chỉ nhận POST
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method Not Allowed" }) };
  }

  // (Tùy chọn) Chặn lạm dụng cơ bản: chỉ cho phép gọi từ domain của bạn.
  // Đặt biến môi trường ALLOWED_ORIGIN = "https://ten-mien-cua-ban.netlify.app"
  // Nếu CHƯA đặt → bỏ qua kiểm tra (để chạy được ngay khi mới setup).
  const allowed = process.env.ALLOWED_ORIGIN;
  if (allowed) {
    const origin = event.headers.origin || event.headers.referer || "";
    if (!origin.startsWith(allowed)) {
      return { statusCode: 403, body: JSON.stringify({ error: "Forbidden origin" }) };
    }
  }

  const KEY = process.env.GROQ_API_KEY;
  if (!KEY) {
    return { statusCode: 500, body: JSON.stringify({ error: "Server thiếu GROQ_API_KEY" }) };
  }

  // Đọc & kiểm tra body
  let messages;
  try {
    ({ messages } = JSON.parse(event.body || "{}"));
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "Body không hợp lệ" }) };
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    return { statusCode: 400, body: JSON.stringify({ error: "Thiếu mảng messages" }) };
  }
  // Giới hạn kích thước để tránh đốt token do payload khổng lồ
  if (JSON.stringify(messages).length > 20000) {
    return { statusCode: 413, body: JSON.stringify({ error: "Nội dung quá dài" }) };
  }

  // Timeout 30s để hàm không treo
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 30000);

  try {
    const r = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + KEY,
      },
      body: JSON.stringify({
        model: MODEL,
        messages,
        temperature: 0.9,
        max_tokens: 500,
        reasoning_effort: "low", // gpt-oss là model reasoning; giữ thấp cho nhanh + trả lời ngắn
      }),
      signal: ctrl.signal,
    });

    const data = await r.json();
    if (!r.ok) {
      // Chuyển tiếp mã lỗi nhưng KHÔNG lộ chi tiết nội bộ
      return { statusCode: r.status, body: JSON.stringify({ error: "Upstream error" }) };
    }
    // buddy.js đọc data.choices[0].message.content → trả đúng dạng này
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ choices: data.choices }),
    };
  } catch (e) {
    const msg = e.name === "AbortError" ? "Upstream timeout" : "Upstream failed";
    return { statusCode: 502, body: JSON.stringify({ error: msg }) };
  } finally {
    clearTimeout(t);
  }
};
