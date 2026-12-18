# HANDOFF — AI Buddy (đọc kỹ trước khi làm)

> ⚠️ **CẬP NHẬT (bản gốc bên dưới đã cũ):** Cloud không còn dùng OpenAI — proxy `netlify/functions/chat.js` hiện gọi **Groq** (`openai/gpt-oss-120b`, key `GROQ_API_KEY`). Proxy đã có origin-check, giới hạn kích thước/role và rate-limit best-effort; file `AI/chat.js` (bản OpenAI cũ) đã bị xóa. Cách cấu hình và deploy hiện hành xem `README.md` mục "AI Buddy proxy & deployment". Phần dưới giữ lại làm bối cảnh lịch sử; đừng làm theo các bước OpenAI trong đó.

Đây là bản bàn giao cho Claude Code. Đọc hết phần này, rồi **hỏi người dùng những câu ở mục "CẦN HỎI"**, sau đó làm theo "VIỆC CẦN LÀM". Người viết bản này (Claude trên web) **không có mạng và không có trình duyệt WebGPU** để chạy thử, nên mọi thứ cần được **verify trên trình duyệt thật** và **search lại tên/giá model hiện tại** trước khi chốt.

---

## 1. Bối cảnh
App học tập "Study Vibe / FocusVille" (Pomodoro + farm + dashboard) của một nhóm học sinh thi cuộc thi vibe-coding RMIT. Ràng buộc cuộc thi: chạy được trên trình duyệt; **được phép có backend nhỏ** (người dùng đã xác nhận với BTC). Tính năng đang thêm: một "AI Buddy" chat — tính cách Gen Z lầy nhưng ấm, gợi hướng giải chứ không cho đáp án thẳng, nản thì động viên học tiếp.

## 2. Kiến trúc đã chốt: 2 bộ não, 1 cửa
Cả app chỉ gọi `BuddyAI.send(text)`. Bên trong tự rẽ nhánh:
- Máy **đã tải** model local → chạy **WebLLM** (online/offline đều được). Luôn ưu tiên local nếu đã tải.
- Máy **chưa tải** + **có mạng** → gọi **cloud** qua proxy `/api/chat`.
- Máy **chưa tải** + **offline** → trả `{error:"OFFLINE_NO_BRAIN"}` để UI mời tải model.

Model local: `Qwen2.5-1.5B-Instruct-q4f16_1-MLC` (đã verify có trong danh mục WebLLM). Cloud: OpenAI (đã chốt sơ bộ), model mẫu `gpt-4o-mini`.

## 3. Hiện trạng (cái gì đã có)
- `buddy.js` — lõi định tuyến + prompt tính cách (SYSTEM_PROMPT) + quản lý lịch sử. **Nhánh LOCAL đã chạy được** sau khi tải. **ĐỪNG sửa SYSTEM_PROMPT trừ khi user yêu cầu** — nó đã được tinh chỉnh đúng gu nhóm.
- `index.html` — trang chạy thử: nút tải model + thanh tiến độ + khung chat. Dùng để test local đứng một mình (không cần server).
- `netlify/functions/chat.js` — proxy cloud (CODE MẪU, cần verify + deploy).
- `netlify.toml` — map `/api/*` → function.

## 4. Cái gì CHƯA xong
- Nhánh **cloud chưa sống**: cần set env `OPENAI_API_KEY` trên Netlify rồi deploy. Tới khi đó `/api/chat` chưa trả gì.
- Proxy **đang mở, chưa có chống lạm dụng**: bất kỳ ai biết URL `/api/chat` đều gọi được và **đốt tiền OpenAI của nhóm**. Đây là rủi ro thật, xem mục 8.
- **Chưa có PWA/service worker** → hiện mất mạng là không mở nổi web, nên nhánh "đã tải + offline" trên thực tế chưa có đất dùng. Cần lát sàn offline (tùy mức ưu tiên user chọn).
- Con AI **chưa ráp vào dashboard FocusVille thật** — mới chạy trên trang demo.

## 5. Hợp đồng giữa buddy.js và proxy (giữ nguyên, đừng phá)
- Front-end POST tới `BuddyConfig.apiEndpoint` (mặc định `/api/chat`) với JSON `{ messages: [...] }` theo định dạng OpenAI (mỗi phần tử `{role, content}`, đã gồm system prompt + lịch sử).
- Proxy phải trả JSON có `choices[0].message.content` (hoặc `{reply: "..."}`). `buddy.js` đọc cả hai dạng.

## 6. VIỆC CẦN LÀM (ưu tiên từ trên xuống)
1. **Bật nhánh cloud**: verify `netlify/functions/chat.js`, set env `OPENAI_API_KEY`, deploy, test `/api/chat`.
2. **Search xác nhận model + giá OpenAI hiện tại** (đừng tin tên model trong code là còn rẻ/đúng) rồi chốt với user.
3. **Test cả hai nhánh** trên Chrome/Edge thật (xem mục 9).
4. **(Nên làm) Chống lạm dụng proxy** — mục 8.
5. **(Tùy user) PWA offline shell** — service worker cache vỏ app để mất mạng vẫn mở được, rồi nhánh local mới có nghĩa.
6. **(Tùy user) Ráp vào dashboard FocusVille** thật thay vì trang demo.

## 7. Cách deploy + set key (Netlify)
- Đặt cây thư mục đúng như đang có: `index.html`, `buddy.js` ở gốc; `netlify.toml` ở gốc; `netlify/functions/chat.js`.
- Netlify dashboard → Site settings → Environment variables → thêm `OPENAI_API_KEY = sk-...`.
- Deploy (qua Git hoặc `netlify deploy --prod`). Sau deploy, front-end gọi `/api/chat` là tới function.
- **Test nhanh proxy**: `curl -X POST https://<site>/api/chat -H "Content-Type: application/json" -d '{"messages":[{"role":"user","content":"chào"}]}'`

## 8. Bảo mật / bẫy cần tránh
- **KEY chỉ sống trong env của Netlify**, không bao giờ vào `buddy.js`, không commit vào Git, không log ra response.
- **Proxy mở = đốt tiền**: cân nhắc tối thiểu một lớp chặn — kiểm tra header `Origin`/`Referer` đúng domain của nhóm, thêm rate-limit đơn giản, hoặc một shared-secret. Hỏi user mức độ họ muốn (xem CẦN HỎI).
- Đặt `max_tokens` thấp và cân nhắc giới hạn độ dài `messages` để khỏi bị spam tốn tiền.

## 9. Cách verify từng phần
- **Local**: mở `index.html` qua URL (Netlify hoặc `npx serve`, KHÔNG mở `file://`), Chrome/Edge có WebGPU, bấm tải, chờ xong, chat → rồi ngắt mạng, chat lại vẫn được.
- **Cloud**: ở máy CHƯA tải model + có mạng, chat phải đi qua `/api/chat` (xem tab Network), `r.source === "cloud"`.
- **Offline-no-brain**: máy chưa tải + ngắt mạng → hiện lời mời tải.

## 10. CẦN HỎI người dùng trước khi làm
1. Đã có tài khoản OpenAI + API key + đã bật billing chưa? (Không có key thì nhánh cloud không test được.)
2. Chốt model nào cho cloud (cân bằng giá/chất lượng)? Mình nên search giá mới rồi đề xuất.
3. Deploy bằng Netlify Git hay Netlify CLI? Repo đã có sẵn `buddy.js`+`index.html` chưa?
4. Muốn chặn lạm dụng proxy ở mức nào (origin-check / rate-limit / shared-secret / chưa cần)?
5. Làm PWA offline ngay bây giờ hay để sau?
6. Muốn ráp AI vào dashboard FocusVille thật luôn, hay giữ trang demo riêng để nộp thi?
7. Có cần trả lời dạng streaming (chữ chạy ra dần) không, hay trả nguyên cục là đủ?

> Nếu user đã trả lời rõ mấy câu trên thì làm luôn; nếu mơ hồ, hỏi 1–2 câu quan trọng nhất (1 và 4) trước.
