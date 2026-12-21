/* ============================================================
   FocusVille – "Ready to use offline" notification card
   - Runs in the BACKGROUND, requires no user action.
   - Once the service worker has cached the whole page → shows a card
     in the top corner announcing the site can be used offline.
   - If the browser allows it, includes an "Install" button (one tap, optional).
   - Dismiss with the × closes the card for THIS session only.
     The card will re-appear next visit until the app is actually installed.
   - Once installed (appinstalled event) → hidden permanently.
   ============================================================ */
(function () {
  "use strict";

  // Chỉ ẩn vĩnh viễn khi app đã được install thật.
  // Xóa key cũ fv-offline-card-dismissed (logic cũ) để không bị block nữa.
  const INSTALLED_KEY = "fv-app-installed";
  try { localStorage.removeItem("fv-offline-card-dismissed"); } catch (_) {}
  if (localStorage.getItem(INSTALLED_KEY) === "1") return;

  let deferredPrompt = null; // PWA install event (if available)
  let cardEl = null;
  let shown = false;

  /* ---------- Capture the install event (if the browser supports it) ---------- */
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // block the default banner, we control it ourselves
    deferredPrompt = e;
    // If the card is already shown, add the install button.
    if (cardEl) addInstallButton();
  });

  // Already installed → hide for good, no need to remind.
  window.addEventListener("appinstalled", () => {
    localStorage.setItem(INSTALLED_KEY, "1");
    removeCard();
  });

  /* ---------- Decide when to show the card ---------- */
  function ready() {
    if (shown) return;
    shown = true;
    buildCard();
  }

  if ("serviceWorker" in navigator) {
    // Once a SW controls the page → assets are being cached → offline OK.
    if (navigator.serviceWorker.controller) {
      ready();
    } else {
      // First visit: wait for the SW to activate and take control.
      navigator.serviceWorker.ready
        .then(() => {
          // controllerchange signals the SW has started serving this page.
          if (navigator.serviceWorker.controller) ready();
          else
            navigator.serviceWorker.addEventListener(
              "controllerchange",
              ready,
              { once: true }
            );
        })
        .catch(() => {});
    }
  }

  /* ---------- Build the card ---------- */
  function buildCard() {
    cardEl = document.createElement("div");
    cardEl.className = "fv-offline-card";
    cardEl.setAttribute("role", "status");
    cardEl.setAttribute("aria-live", "polite");
    cardEl.innerHTML = `
      <button class="fv-oc-close" aria-label="Dismiss notification">&times;</button>
      <div class="fv-oc-icon" aria-hidden="true">📶</div>
      <div class="fv-oc-body">
        <div class="fv-oc-title">Ready to use offline ✓</div>
        <div class="fv-oc-text">
          You can open FocusVille even without internet — nothing else to do.
        </div>
        <div class="fv-oc-actions"></div>
      </div>
    `;
    document.body.appendChild(cardEl);

    // × button: chỉ ẩn phiên này, KHÔNG ghi nhớ vĩnh viễn
    cardEl
      .querySelector(".fv-oc-close")
      .addEventListener("click", removeCard);

    if (deferredPrompt) addInstallButton();

    // slide-in effect
    requestAnimationFrame(() => cardEl.classList.add("fv-oc-show"));

    // Always auto-hide: 12s for the plain notice, 20s when it carries an
    // install button (it used to stay on screen forever and covered content).
    setTimeout(() => {
      if (cardEl && !cardEl.dataset.installable) removeCard();
    }, 12000);
    setTimeout(() => {
      if (cardEl) removeCard();
    }, 20000);
  }

  function addInstallButton() {
    if (!cardEl) return;
    const actions = cardEl.querySelector(".fv-oc-actions");
    if (!actions || actions.querySelector(".fv-oc-install")) return;
    cardEl.dataset.installable = "1"; // with an install button, don't auto-hide

    const btn = document.createElement("button");
    btn.className = "fv-oc-install";
    btn.textContent = "Install app";
    btn.addEventListener("click", async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      try {
        await deferredPrompt.userChoice;
      } catch (_) {}
      deferredPrompt = null;
      // appinstalled event sẽ ghi nhớ vĩnh viễn; ở đây chỉ ẩn card
      removeCard();
    });
    actions.appendChild(btn);

    // update the copy to fit the "installable" context
    const text = cardEl.querySelector(".fv-oc-text");
    if (text)
      text.textContent =
        "Install it to your home screen for quick access and offline use.";
  }

  function removeCard() {
    if (!cardEl) return;
    cardEl.classList.remove("fv-oc-show");
    const el = cardEl;
    cardEl = null;
    setTimeout(() => el.remove(), 350);
  }
})();
