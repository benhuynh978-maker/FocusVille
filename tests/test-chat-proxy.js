// Kiểm tra proxy Groq (netlify/functions/chat.js) bằng fetch giả — KHÔNG gọi Groq thật.
//   node tests/test-chat-proxy.js
const assert = require("assert");
const path = require("path");

process.env.GROQ_API_KEY = "test-secret-key";
delete process.env.ALLOWED_ORIGIN;

const { handler } = require(path.join(__dirname, "..", "netlify", "functions", "chat.js"));

const SITE = "https://poetic-jelly-3924ef.netlify.app";
let ipCounter = 0;
const freshIp = () => "10.0.0." + ++ipCounter; // mỗi test 1 IP để không dính rate-limit của nhau

const okBody = (extra = {}) =>
  JSON.stringify({ messages: [{ role: "system", content: "sys" }, { role: "user", content: "hi" }], ...extra });

const call = (over = {}) =>
  handler({
    httpMethod: "POST",
    headers: { origin: SITE, "x-nf-client-connection-ip": freshIp(), ...(over.headers || {}) },
    body: "body" in over ? over.body : okBody(),
    ...(over.httpMethod ? { httpMethod: over.httpMethod } : {}),
  });

let upstreamCalls = [];
function mockGroq(status, json) {
  upstreamCalls = [];
  global.fetch = async (url, opts) => {
    upstreamCalls.push({ url, opts });
    return { ok: status >= 200 && status < 300, status, json: async () => json };
  };
}

const tests = [];
const test = (name, fn) => tests.push([name, fn]);

test("GET → 405", async () => {
  mockGroq(200, {});
  assert.strictEqual((await call({ httpMethod: "GET" })).statusCode, 405);
});

test("thiếu Origin/Referer → 403", async () => {
  mockGroq(200, {});
  const r = await handler({ httpMethod: "POST", headers: { "x-nf-client-connection-ip": freshIp() }, body: okBody() });
  assert.strictEqual(r.statusCode, 403);
  assert.strictEqual(upstreamCalls.length, 0);
});

test("origin lạ → 403", async () => {
  mockGroq(200, {});
  assert.strictEqual((await call({ headers: { origin: "https://evil.example" } })).statusCode, 403);
});

test("origin giả kiểu hậu tố (site.netlify.app.evil.com) → 403", async () => {
  mockGroq(200, {});
  const r = await call({ headers: { origin: SITE + ".evil.com" } });
  assert.strictEqual(r.statusCode, 403);
});

test("origin http (không https) → 403", async () => {
  mockGroq(200, {});
  const r = await call({ headers: { origin: SITE.replace("https", "http") } });
  assert.strictEqual(r.statusCode, 403);
});

test("deploy preview của cùng site → được phép", async () => {
  mockGroq(200, { choices: [{ message: { content: "ok" } }] });
  const r = await call({ headers: { origin: "https://deploy-preview-7--poetic-jelly-3924ef.netlify.app" } });
  assert.strictEqual(r.statusCode, 200);
});

test("chỉ có Referer đúng site → được phép", async () => {
  mockGroq(200, { choices: [{ message: { content: "ok" } }] });
  const r = await handler({
    httpMethod: "POST",
    headers: { referer: SITE + "/src/views/dashboard.html", "x-nf-client-connection-ip": freshIp() },
    body: okBody(),
  });
  assert.strictEqual(r.statusCode, 200);
});

test("ALLOWED_ORIGIN bổ sung origin tuỳ chọn", async () => {
  process.env.ALLOWED_ORIGIN = "https://custom.example, https://other.example/";
  try {
    mockGroq(200, { choices: [] });
    assert.strictEqual((await call({ headers: { origin: "https://other.example" } })).statusCode, 200);
  } finally {
    delete process.env.ALLOWED_ORIGIN;
  }
});

test("JSON hỏng → 400", async () => {
  mockGroq(200, {});
  assert.strictEqual((await call({ body: "{nope" })).statusCode, 400);
});

test("messages rỗng / không phải mảng → 400", async () => {
  mockGroq(200, {});
  assert.strictEqual((await call({ body: JSON.stringify({ messages: [] }) })).statusCode, 400);
  assert.strictEqual((await call({ body: JSON.stringify({ messages: "x" }) })).statusCode, 400);
});

test("role lạ / content không phải chuỗi → 400", async () => {
  mockGroq(200, {});
  const bad = (m) => call({ body: JSON.stringify({ messages: [m] }) });
  assert.strictEqual((await bad({ role: "tool", content: "x" })).statusCode, 400);
  assert.strictEqual((await bad({ role: "user", content: { a: 1 } })).statusCode, 400);
  assert.strictEqual((await bad(null)).statusCode, 400);
});

test("quá nhiều message → 413", async () => {
  mockGroq(200, {});
  const messages = Array.from({ length: 31 }, () => ({ role: "user", content: "x" }));
  assert.strictEqual((await call({ body: JSON.stringify({ messages }) })).statusCode, 413);
});

test("một message quá dài → 413; tổng quá lớn → 413", async () => {
  mockGroq(200, {});
  const long = { role: "user", content: "x".repeat(4001) };
  assert.strictEqual((await call({ body: JSON.stringify({ messages: [long] }) })).statusCode, 413);
  const many = Array.from({ length: 6 }, () => ({ role: "user", content: "x".repeat(4000) }));
  assert.strictEqual((await call({ body: JSON.stringify({ messages: many }) })).statusCode, 413);
  assert.strictEqual(upstreamCalls.length, 0);
});

test("payload thật của buddy.js (system 1.6k + 12 lịch sử + 1) → 200", async () => {
  mockGroq(200, { choices: [{ message: { content: "yo" } }] });
  const msgs = [{ role: "system", content: "s".repeat(1600) }];
  for (let i = 0; i < 12; i++) msgs.push({ role: i % 2 ? "assistant" : "user", content: "m".repeat(300) });
  msgs.push({ role: "user", content: "hi" });
  assert.strictEqual((await call({ body: JSON.stringify({ messages: msgs }) })).statusCode, 200);
});

test("chuyển tiếp: key ở header Authorization, model/max_tokens do server đặt, client không ép được", async () => {
  mockGroq(200, { choices: [{ message: { content: "yo" } }] });
  const r = await call({ body: okBody({ model: "evil-model", max_tokens: 999999 }) });
  assert.strictEqual(r.statusCode, 200);
  const sent = JSON.parse(upstreamCalls[0].opts.body);
  assert.strictEqual(sent.model, "openai/gpt-oss-120b");
  assert.strictEqual(sent.max_tokens, 500);
  assert.strictEqual(upstreamCalls[0].opts.headers.Authorization, "Bearer test-secret-key");
  assert.ok(!upstreamCalls[0].url.includes("test-secret-key"), "key không được nằm trong URL");
});

test("response không lộ key; chỉ trả choices", async () => {
  mockGroq(200, { choices: [{ message: { content: "yo" } }], secret: "x", usage: {} });
  const r = await call();
  assert.ok(!r.body.includes("test-secret-key"));
  assert.deepStrictEqual(Object.keys(JSON.parse(r.body)), ["choices"]);
});

test("lỗi upstream giữ mã HTTP, không lộ chi tiết nội bộ", async () => {
  mockGroq(429, { error: { message: "internal detail with org-123" } });
  const r = await call();
  assert.strictEqual(r.statusCode, 429);
  assert.ok(!r.body.includes("org-123"));
});

test("fetch ném lỗi → 502", async () => {
  global.fetch = async () => { throw new Error("boom"); };
  assert.strictEqual((await call()).statusCode, 502);
});

test("thiếu GROQ_API_KEY → 500", async () => {
  mockGroq(200, {});
  const saved = process.env.GROQ_API_KEY;
  delete process.env.GROQ_API_KEY;
  try {
    assert.strictEqual((await call()).statusCode, 500);
  } finally {
    process.env.GROQ_API_KEY = saved;
  }
});

test("rate-limit: request thứ 21 trong 1 phút từ cùng IP → 429 (IP khác vẫn qua)", async () => {
  mockGroq(200, { choices: [] });
  const ip = "203.0.113.9";
  const h = { "x-nf-client-connection-ip": ip };
  for (let i = 0; i < 20; i++) assert.strictEqual((await call({ headers: h })).statusCode, 200, "lần " + (i + 1));
  const blocked = await call({ headers: h });
  assert.strictEqual(blocked.statusCode, 429);
  assert.strictEqual(blocked.headers["Retry-After"], "60");
  assert.strictEqual((await call()).statusCode, 200);
});

(async () => {
  let failed = 0;
  for (const [name, fn] of tests) {
    try {
      await fn();
      console.log("✅", name);
    } catch (e) {
      failed++;
      console.log("❌", name, "\n    ", e.message);
    }
  }
  if (failed) {
    console.log(`\n${failed}/${tests.length} test FAIL`);
    process.exit(1);
  }
  console.log(`\n🎉 CHAT PROXY OK (${tests.length} test)`);
})();
