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

/* ---------- Chống lạm dụng ----------
   Proxy này công khai trên internet; không chặn thì ai biết URL cũng đốt
   quota Groq của nhóm. Các lớp dưới đây giảm rủi ro, KHÔNG phải bảo vệ tuyệt
   đối (header Origin có thể bị giả bởi client không phải trình duyệt). */

// Origin được phép: site production + deploy preview/branch deploy của cùng site
// (Netlify đặt tên dạng "deploy-preview-N--<site>.netlify.app"). Có thể bổ sung
// thêm origin chính xác qua biến môi trường ALLOWED_ORIGIN (phân tách bằng dấu phẩy).
const DEFAULT_ORIGIN_PATTERNS = [/^https:\/\/([a-z0-9-]+--)?poetic-jelly-3924ef\.netlify\.app$/];

const LIMITS = {
  maxMessages: 30,        // client hiện gửi tối đa ~14 (system + 12 lịch sử + 1)
  maxContentChars: 4000,  // mỗi message
  maxTotalChars: 20000,   // cả payload
  ratePerMinute: 20,      // mỗi IP
};
const ALLOWED_ROLES = new Set(["system", "user", "assistant"]);

function isAllowedOrigin(headers) {
  const raw = headers.origin || headers.referer || "";
  let origin;
  try {
    origin = new URL(raw).origin; // chuẩn hoá; "https://x.app.evil.com" ≠ "https://x.app"
  } catch {
    return false;
  }
  const extra = (process.env.ALLOWED_ORIGIN || "")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  return extra.includes(origin) || DEFAULT_ORIGIN_PATTERNS.some((re) => re.test(origin));
}

function validateMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0) {
    return { status: 400, error: "Thiếu mảng messages" };
  }
  if (messages.length > LIMITS.maxMessages) {
    return { status: 413, error: "Quá nhiều tin nhắn" };
  }
  let total = 0;
  for (const m of messages) {
    if (!m || typeof m !== "object" || !ALLOWED_ROLES.has(m.role) || typeof m.content !== "string") {
      return { status: 400, error: "Tin nhắn không hợp lệ" };
    }
    if (m.content.length > LIMITS.maxContentChars) {
      return { status: 413, error: "Nội dung quá dài" };
    }
    total += m.content.length;
  }
  if (total > LIMITS.maxTotalChars) {
    return { status: 413, error: "Nội dung quá dài" };
  }
  return null;
}

// Rate-limit best-effort: Netlify Functions không có trạng thái chung giữa các
// instance, nên bộ đếm này chỉ có tác dụng trong 1 instance đang "ấm".
// Muốn giới hạn chắc chắn → dùng rate limiting gốc của Netlify (xem README).
const hits = new Map(); // ip -> [timestamps]
function clientIp(headers) {
  return (
    headers["x-nf-client-connection-ip"] ||
    (headers["x-forwarded-for"] || "").split(",")[0].trim() ||
    "unknown"
  );
}
function isRateLimited(ip, now = Date.now()) {
  const windowStart = now - 60000;
  const recent = (hits.get(ip) || []).filter((t) => t > windowStart);
  if (recent.length >= LIMITS.ratePerMinute) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) { // chặn map phình vô hạn
    for (const [k, v] of hits) if (!v.some((t) => t > windowStart)) hits.delete(k);
  }
  return false;
}

exports.handler = async (event) => {
  // Chỉ nhận POST
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Method Not Allowed" }) };
  }

  const headers = event.headers || {};

  // 1) Origin: chỉ nhận từ site của nhóm. Thiếu Origin/Referer → từ chối.
  if (!isAllowedOrigin(headers)) {
    return { statusCode: 403, body: JSON.stringify({ error: "Forbidden origin" }) };
  }

  // 2) Rate-limit best-effort theo IP.
  if (isRateLimited(clientIp(headers))) {
    return {
      statusCode: 429,
      headers: { "Retry-After": "60" },
      body: JSON.stringify({ error: "Too many requests" }),
    };
  }

  const KEY = process.env.GROQ_API_KEY;
  if (!KEY) {
    return { statusCode: 500, body: JSON.stringify({ error: "Server thiếu GROQ_API_KEY" }) };
  }

  // 3) Đọc & kiểm tra body
  let messages;
  try {
    ({ messages } = JSON.parse(event.body || "{}"));
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "Body không hợp lệ" }) };
  }
  const problem = validateMessages(messages);
  if (problem) {
    return { statusCode: problem.status, body: JSON.stringify({ error: problem.error }) };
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
