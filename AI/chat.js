// netlify/functions/chat.js
// Proxy giữ OPENAI_API_KEY. Front-end gọi POST /api/chat với { messages },
// hàm này gắn key rồi chuyển tiếp sang OpenAI. KEY KHÔNG BAO GIỜ ra front-end.

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  const KEY = process.env.OPENAI_API_KEY;
  if (!KEY) {
    return { statusCode: 500, body: JSON.stringify({ error: "Server thiếu OPENAI_API_KEY" }) };
  }

  let messages;
  try {
    ({ messages } = JSON.parse(event.body || "{}"));
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "Body không hợp lệ" }) };
  }
  if (!Array.isArray(messages)) {
    return { statusCode: 400, body: JSON.stringify({ error: "Thiếu mảng messages" }) };
  }

  try {
    const r = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + KEY },
      body: JSON.stringify({
        model: "gpt-4o-mini", // <-- đổi model ở đây; verify tên+giá hiện tại trước khi chốt
        messages,
        temperature: 0.9,     // cao cho lầy lội tự nhiên
        max_tokens: 500,      // trả lời ngắn kiểu chat -> đỡ tốn tiền
      }),
    });

    const data = await r.json();
    if (!r.ok) {
      return { statusCode: r.status, body: JSON.stringify(data) };
    }
    // buddy.js đọc data.choices[0].message.content -> trả đúng dạng này
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ choices: data.choices }),
    };
  } catch (e) {
    return { statusCode: 502, body: JSON.stringify({ error: e.message }) };
  }
};
