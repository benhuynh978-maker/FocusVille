/* ═══════════════════════════════════════════════════════════
   buddy-widget.js — giao diện chat pixel cho AI Buddy trên dashboard
   - Tự nạp lõi AI/buddy.js (định tuyến local/cloud), rồi nối UI vào.
   - Đóng gói trong IIFE, KHÔNG đẻ biến toàn cục (ngoài window.BuddyAI do lõi tạo).
   - Không đụng tới dashboard.js / game.
═══════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  // Đường dẫn tới lõi (cùng workspace, trong thư mục AI/)
  var CORE_SRC = "/AI/buddy.js?v=4";

  // Avatar pixel của Buddy — quả BƠ blocky có mặt cười dễ thương
  var AVATAR_SVG =
    '<svg viewBox="0 0 16 16" shape-rendering="crispEdges" class="buddy-head-avatar">' +
    // vỏ ngoài (xanh đậm) — dáng quả bơ: hẹp trên, phình dưới
    '<rect x="6" y="1" width="4" height="2" fill="#3f6e3a"/>' +
    '<rect x="5" y="3" width="6" height="2" fill="#3f6e3a"/>' +
    '<rect x="4" y="5" width="8" height="3" fill="#3f6e3a"/>' +
    '<rect x="3" y="8" width="10" height="5" fill="#3f6e3a"/>' +
    '<rect x="4" y="13" width="8" height="2" fill="#3f6e3a"/>' +
    // thịt bơ (xanh nõn chuối) — thụt vào trong vỏ 1px
    '<rect x="6" y="2" width="4" height="2" fill="#a7d490"/>' +
    '<rect x="5" y="4" width="6" height="2" fill="#a7d490"/>' +
    '<rect x="5" y="6" width="6" height="2" fill="#c3e3a8"/>' +
    '<rect x="4" y="8" width="8" height="4" fill="#c3e3a8"/>' +
    '<rect x="5" y="12" width="6" height="2" fill="#a7d490"/>' +
    // viền sáng cạnh trái (khối 3D)
    '<rect x="5" y="6" width="1" height="6" fill="#d8eec4"/>' +
    // hạt nâu tròn ở giữa-dưới
    '<rect x="6" y="9" width="4" height="3" fill="#9b6a3c"/>' +
    '<rect x="6" y="9" width="2" height="1" fill="#b9824f"/>' +
    // mặt cười dễ thương trên phần thịt
    '<rect x="6" y="6" width="1" height="1" fill="#1e1e2e"/>' +
    '<rect x="9" y="6" width="1" height="1" fill="#1e1e2e"/>' +
    '<rect x="7" y="8" width="2" height="1" fill="#d4847a"/>' +  // miệng cười nhỏ
    '</svg>';

  // Hoa pixel trang trí (tái dùng tinh thần sprite của website)
  var FLOWER_SVG =
    '<svg viewBox="0 0 8 11" shape-rendering="crispEdges" class="buddy-head-deco">' +
    '<rect x="3" y="4" width="2" height="6" fill="#67a257"/>' +
    '<rect x="1" y="1" width="6" height="4" fill="#e8a7b0"/>' +
    '<rect x="3" y="2" width="2" height="2" fill="#f7f3e6"/></svg>';

  var els = {};   // tham chiếu DOM
  var busy = false;

  /* ---------- Dựng DOM widget ---------- */
  function buildDOM() {
    var fab = document.createElement("button");
    fab.className = "buddy-fab";
    fab.setAttribute("aria-label", "Open chat with Buddy");
    fab.innerHTML = '🥑<span class="buddy-fab-badge">AI</span>' +
                    '<span class="buddy-fab-zap hidden" title="Download to chat offline">⚡</span>';

    var panel = document.createElement("div");
    panel.className = "buddy-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Chat with Buddy");
    panel.innerHTML =
      '<div class="buddy-head">' +
        AVATAR_SVG +
        '<div class="buddy-head-info">' +
          '<div class="buddy-head-name">BUDDY</div>' +
          '<div class="buddy-head-status">' +
            '<span class="buddy-dot off" id="buddy-dot"></span>' +
            '<span id="buddy-status-text">connecting…</span>' +
          '</div>' +
        '</div>' +
        FLOWER_SVG +
        '<button class="buddy-head-close" aria-label="Close">✕</button>' +
      '</div>' +
      // ── Thanh mời tải offline (ẩn mặc định, JS bật khi cloud + chưa tải) ──
      '<div class="buddy-offer hidden" id="buddy-offer">' +
        '<span class="buddy-offer-ic">💾</span>' +
        '<span class="buddy-offer-txt">Download Buddy → <b>chat offline</b></span>' +
        '<button class="buddy-offer-btn" id="buddy-offer-btn">⚡ Download</button>' +
      '</div>' +
      '<div class="buddy-log" id="buddy-log"></div>' +
      '<div class="buddy-foot">' +
        '<input class="buddy-input" id="buddy-input" type="text" ' +
               'placeholder="Message Buddy…" autocomplete="off" maxlength="500">' +
        '<button class="buddy-send" id="buddy-send" aria-label="Send">➤</button>' +
      '</div>' +
      // ── Popup xác nhận tải (~1GB) ──
      '<div class="buddy-confirm-overlay" id="buddy-confirm">' +
        '<div class="buddy-confirm-box">' +
          '<h4>Download Buddy?</h4>' +
          '<p>Download the AI brain (~1&nbsp;GB) to chat <b>offline</b> forever. Only download once.</p>' +
          '<div class="warn">⚠️ Heavy (~1GB) — use <b>Wi-Fi</b> to save cellular data.</div>' +
          '<div class="buddy-confirm-actions">' +
            '<button class="buddy-confirm-cancel" id="buddy-confirm-cancel">Later</button>' +
            '<button class="buddy-confirm-ok" id="buddy-confirm-ok">Download Now</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(fab);
    document.body.appendChild(panel);

    els.fab = fab;
    els.panel = panel;
    els.log = panel.querySelector("#buddy-log");
    els.input = panel.querySelector("#buddy-input");
    els.send = panel.querySelector("#buddy-send");
    els.dot = panel.querySelector("#buddy-dot");
    els.statusText = panel.querySelector("#buddy-status-text");
    els.close = panel.querySelector(".buddy-head-close");
    els.zap = fab.querySelector(".buddy-fab-zap");
    els.offer = panel.querySelector("#buddy-offer");
    els.offerBtn = panel.querySelector("#buddy-offer-btn");
    els.confirm = panel.querySelector("#buddy-confirm");
    els.confirmOk = panel.querySelector("#buddy-confirm-ok");
    els.confirmCancel = panel.querySelector("#buddy-confirm-cancel");
  }

  /* ---------- Thêm tin nhắn ---------- */
  function add(text, who) {            // who: 'me' | 'bd' | 'sys'
    var d = document.createElement("div");
    d.className = "buddy-msg " + who;
    d.textContent = text;
    els.log.appendChild(d);
    scrollDown();
    return d;
  }
  function scrollDown() { els.log.scrollTop = els.log.scrollHeight; }

  function showTyping() {
    var d = document.createElement("div");
    d.className = "buddy-msg bd buddy-typing";
    d.innerHTML = "<span></span><span></span><span></span>";
    els.log.appendChild(d);
    scrollDown();
    return d;
  }

  /* ---------- Cập nhật trạng thái 2-bộ-não + gợi ý tải offline ---------- */
  var downloading = false;
  function refreshStatus() {
    if (!window.BuddyAI) return;
    var ready = BuddyAI.isLocalReady();
    if (ready) {
      els.dot.className = "buddy-dot local";
      els.statusText.textContent = "Local AI · offline capable";
    } else if (navigator.onLine) {
      els.dot.className = "buddy-dot cloud";
      els.statusText.textContent = "online · ready";
    } else {
      els.dot.className = "buddy-dot off";
      els.statusText.textContent = "offline · AI download needed";
    }
    // Gợi ý tải offline: hiện khi CHƯA tải và KHÔNG đang tải dở.
    var shouldOffer = !ready && !downloading;
    if (els.zap) els.zap.classList.toggle("hidden", !shouldOffer);
    if (els.offer && !downloading) {
      els.offer.classList.toggle("hidden", !shouldOffer);
      // nếu đã tải xong thì đổi thanh mời thành "đã lưu offline"
      if (ready) markOfferDone();
    }
  }

  function markOfferDone() {
    els.offer.classList.remove("hidden");
    els.offer.classList.add("done");
    els.offer.innerHTML =
      '<span class="buddy-offer-ic">✓</span>' +
      '<span class="buddy-offer-txt"><b>Saved offline</b> · chat anytime</span>';
  }

  /* ---------- Mở popup xác nhận tải (~1GB) ---------- */
  function askDownload() {
    // Kiểm tra WebGPU ngay — nếu không hỗ trợ thì báo lỗi luôn, đỡ mất công tải rồi lỗi
    if (!navigator.gpu) {
      add(
        "⚠️ Downloading AI requires WebGPU. Use Chrome or Edge version 113+ " +
        "and enable Hardware Acceleration in Settings.",
        "sys"
      );
      return;
    }
    els.confirm.classList.add("show");
  }
  function closeConfirm() {
    els.confirm.classList.remove("show");
  }

  /* ---------- Tải bộ não, hiện tiến độ ngay trong thanh mời ---------- */
  function startDownload() {
    closeConfirm();
    downloading = true;
    if (els.zap) els.zap.classList.add("hidden");
    // biến thanh mời thành thanh tiến độ
    els.offer.classList.remove("hidden", "done");
    els.offer.innerHTML =
      '<div class="buddy-offer-progress">' +
        '<div class="lbl" id="buddy-dl-lbl">Downloading AI brain… (you can chat while waiting)</div>' +
        '<div class="bar"><i id="buddy-dl-bar"></i></div>' +
      '</div>';
    var bar = els.offer.querySelector("#buddy-dl-bar");
    var lbl = els.offer.querySelector("#buddy-dl-lbl");
    add("Downloading the brain to your device — chat as usual, I'll let you know when it's done 🫶", "sys");

    BuddyAI.downloadLocalBrain(function (p) {
      if (p && typeof p.progress === "number") {
        bar.style.width = (p.progress * 100) + "%";
        if (p.text) lbl.textContent = p.text;
      }
    }).then(function () {
      downloading = false;
      markOfferDone();
      add("Done! Now we can chat even without internet 🎉", "sys");
      refreshStatus();
    }).catch(function (e) {
      downloading = false;
      var errMsg = e && e.message || String(e);
      // Phân loại lỗi để hiển thị gợi ý cụ thể
      var hint;
      if (!navigator.gpu || errMsg.indexOf("WebGPU") !== -1 || errMsg.indexOf("GPU") !== -1) {
        hint = "Needs Chrome/Edge 113+ and Hardware Acceleration enabled in Settings.";
      } else if (errMsg.indexOf("CDN") !== -1 || errMsg.indexOf("WebLLM") !== -1 || errMsg.indexOf("fetch") !== -1) {
        hint = "Failed to load AI library. Check your network and try again.";
      } else if (errMsg.indexOf("adapter") !== -1) {
        hint = "GPU not working. Enable Hardware Acceleration and restart Chrome.";
      } else {
        hint = "Unknown error — retry or use the latest Chrome.";
      }
      els.offer.classList.remove("done");
      els.offer.innerHTML =
        '<span class="buddy-offer-ic">⚠️</span>' +
        '<span class="buddy-offer-txt"><b>Download failed</b> — ' + hint + '</span>' +
        '<button class="buddy-offer-btn" id="buddy-offer-btn">Retry</button>';
      els.offer.querySelector("#buddy-offer-btn").onclick = askDownload;
      // In lỗi chi tiết ra chat để debug
      add("❌ Download error: " + errMsg, "sys");
      console.error("[Buddy download]", e);
      refreshStatus();
    });
  }

  /* ---------- Khi offline + chưa tải: mời tải (mở popup xác nhận) ---------- */
  function showDownloadInvite() {
    var box = document.createElement("div");
    box.className = "buddy-dl-invite";
    box.innerHTML =
      "<p>📴 I'm offline so I'm taking a break. Download the AI brain to chat offline next time?</p>" +
      '<button class="buddy-dl-btn">⚡ Download AI</button>';
    els.log.appendChild(box);
    scrollDown();
    box.querySelector(".buddy-dl-btn").onclick = askDownload;
  }

  /* ---------- Gửi tin ---------- */
  function send() {
    var text = els.input.value.trim();
    if (!text || busy) return;
    els.input.value = "";
    add(text, "me");
    busy = true;
    els.send.disabled = true;

    var typing = showTyping();
    BuddyAI.send(text).then(function (r) {
      typing.remove();
      if (r.error === "OFFLINE_NO_BRAIN") {
        showDownloadInvite();
      } else if (r.error) {
        add("Oops, an error occurred: " + r.error, "sys");
      } else {
        add(r.reply, "bd");
      }
    }).catch(function (e) {
      typing.remove();
      add("Error: " + (e && e.message || e), "sys");
    }).finally(function () {
      busy = false;
      els.send.disabled = false;
      els.input.focus();
      refreshStatus();
    });
  }

  /* ---------- Mở / đóng ---------- */
  var greeted = false;
  function openPanel() {
    els.panel.classList.add("open");
    els.fab.classList.add("open");
    els.input.focus();
    if (!greeted) {
      greeted = true;
      // Thông báo chào mừng + Cảnh báo bằng tiếng Anh
      add("Yo! I'm Buddy 👋 Need any help with your studies?", "bd");
      add("⚠️ Note: AI cannot be used without an internet connection unless you download it first. Also, AI can make mistakes in its answers or language.", "sys");
    }
  }
  function closePanel() {
    els.panel.classList.remove("open");
    els.fab.classList.remove("open");
  }

  /* ---------- Nạp lõi rồi gắn sự kiện ---------- */
  function loadCore() {
    return new Promise(function (resolve, reject) {
      if (window.BuddyAI) return resolve();
      var s = document.createElement("script");
      s.src = CORE_SRC;
      s.onload = resolve;
      s.onerror = function () { reject(new Error("Không nạp được " + CORE_SRC)); };
      document.head.appendChild(s);
    });
  }

  function init() {
    buildDOM();

    els.fab.onclick = openPanel;
    els.close.onclick = closePanel;
    els.send.onclick = send;
    els.offerBtn.onclick = askDownload;
    els.confirmOk.onclick = startDownload;
    els.confirmCancel.onclick = closeConfirm;
    els.input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); send(); }
    });
    window.addEventListener("online", refreshStatus);
    window.addEventListener("offline", refreshStatus);

    // Tự đóng panel khi farm game mở (body.farm-playing) để không bị đè giao diện
    var bodyObs = new MutationObserver(function () {
      if (document.body.classList.contains("farm-playing")) {
        closePanel();
      }
    });
    bodyObs.observe(document.body, { attributes: true, attributeFilter: ["class"] });

    loadCore().then(function () {
      refreshStatus();
      // nếu đã tải model trước đó -> nạp lại từ cache (không tải mạng lại)
      if (BuddyAI.isLocalReady && BuddyAI.isLocalReady()) {
        BuddyAI.warmUpLocal().catch(function () {});
      }
    }).catch(function (e) {
      els.statusText.textContent = "failed to load AI";
      console.error("[Buddy]", e);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
