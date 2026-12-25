/* FocusVille Christmas, P3 (DesignChrismast.md §7, §10, §11.2): "Light the village tree".
   Runs only when the head script has set html[data-season="xmas"]. Purely decorative: the tree is
   aria-hidden and the Today stats stay the source of truth.
   · Strands = today's completed pomodoros (the qs-pomodoros stat), capped at 4; the 4th also lights the star.
   · A new strand lights when the Home banner is in view (IntersectionObserver), 700ms after the session ends.
   · One scripted moment at a time (Home), 300ms apart: winter cross-fade + snow fade-in (first open of the
     season) → daily lights check (24 Dec evening/night: the sleigh instead) → waiting strands → toast last.
     At most 2 load moments; a running focus timer, Start or reduced motion jumps to the end states.
   · ?date=YYYY-MM-DD rehearses 24/25 Dec (never saved). Pomodoro counts always use the real date.
   P6 (§10): taskDone() (tick reveal + snow sparkle on check) and roundDone() (flashcard round >= 80%: count-up + gold star).
   The season copy map (SEASON_COPY) lives in dashboard.js. */
(function () {
  "use strict";
  if (document.documentElement.getAttribute("data-season") !== "xmas") return;
  const page = document.getElementById("page-dashboard");
  const banner = page && page.querySelector(".pv-banner");
  const tree = banner && banner.querySelector(".xm-tree");
  if (!tree) return;
  const sky = banner.querySelector(".xm-sky");
  const gifts = banner.querySelector(".xm-gifts");

  const COPY = typeof SEASON_COPY !== "undefined" ? SEASON_COPY : {}; // the one season copy map lives in dashboard.js
  const RM = window.matchMedia("(prefers-reduced-motion: reduce)");
  const store = (s) => ({
    get: (k) => { try { return s.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { s.setItem(k, v); } catch (e) { /* private mode */ } },
  });
  const local = store(window.localStorage), session = store(window.sessionStorage);

  /* ── dates ── */
  function seasonDate() {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(new URLSearchParams(location.search).get("date") || "");
    const now = new Date();
    return m ? new Date(+m[1], +m[2] - 1, +m[3], now.getHours(), now.getMinutes()) : now;
  }
  const dayKey = (d) => d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  const isDec = (d, n) => d.getMonth() === 11 && d.getDate() === n;
  const seasonYear = (d) => String(d.getMonth() < 6 ? d.getFullYear() - 1 : d.getFullYear());
  const isNight = () => page.dataset.tod === "evening" || page.dataset.tod === "night";

  /* ── tree state ── */
  function earned() {
    const s = typeof statsData !== "undefined" ? statsData : null;
    if (!s || s.date !== new Date().toDateString()) return 0;
    return Math.min(4, s.todayPomodoros || 0);
  }
  let shown = earned();
  tree.dataset.lights = String(shown);
  const focusRunning = () => typeof timerState !== "undefined" && timerState.running && timerState.mode === "pomodoro";
  const wait = (el, ms, done) => { // animationend with a timeout fallback (hidden tabs, interrupted animations)
    let t = 0;
    const end = () => { clearTimeout(t); el.removeEventListener("animationend", onEnd); done(); };
    const onEnd = (e) => { if (e.target === el || el.contains(e.target)) end(); };
    el.addEventListener("animationend", onEnd);
    t = setTimeout(end, ms);
    return end;
  };

  /* ── the queue ── */
  let queue = [], current = null, visible = false, loadMoments = 0;
  function enqueue(item) { queue.push(item); pump(); }
  function pump() {
    if (current || !queue.length || !visible) return;
    const item = queue.shift();
    if (RM.matches || focusRunning() || (item.load && loadMoments >= 2) || item.skip?.()) {
      item.end();
      if (!queue.length) idle();
      return pump();
    }
    if (item.load) loadMoments++;
    let done = false;
    current = item;
    item.finish = () => {
      if (done) return;
      done = true;
      item.end();
      current = null;
      if (!queue.length) idle();
      setTimeout(pump, 300);
    };
    item.play(item.finish);
  }
  function skipAll() {
    if (current) current.finish();
    while (queue.length) queue.shift().end();
  }

  const firstOpen = local.get("fv_season_seen") !== seasonYear(seasonDate());

  function firstOpenItem() {
    const tod = page.dataset.tod || "morning";
    const normal = "../../assets/pixel/" + (tod === "morning" ? "home-banner" : "home-banner-" + tod) + ".webp";
    let stop = null;
    return {
      load: true,
      play(finish) {
        const img = new Image();
        let started = false;
        const go = () => {
          if (started) return;
          started = true;
          banner.style.setProperty("--pv-banner-prev", 'url("' + normal + '")');
          banner.classList.remove("pv-xfade");
          void banner.offsetWidth;
          banner.classList.add("pv-xfade");
          document.documentElement.classList.add("xm-snow-in");
          stop = setTimeout(finish, 2700); // 1.6s cross-fade, snow: far 2s, near 0.6s later
        };
        img.onload = go;
        img.onerror = finish;
        img.src = normal;
        setTimeout(() => { if (!started) finish(); }, 1500); // never hold the queue for a slow network
      },
      end() {
        clearTimeout(stop);
        banner.classList.remove("pv-xfade");
        document.documentElement.classList.remove("xm-snow-in");
      },
    };
  }

  function checkItem() {
    let stop = null;
    return {
      load: true,
      play(finish) {
        tree.classList.add("xm-checking");
        stop = wait(tree.querySelector(".xm-t-check"), 1800, finish);
      },
      end() {
        tree.classList.remove("xm-checking");
        local.set("fv_xm_check", dayKey(seasonDate()));
      },
    };
  }

  function sleighItem() {
    return {
      load: true,
      play(finish) {
        sky.classList.add("xm-fly");
        wait(sky.querySelector(".xm-sleigh"), 5200, finish);
      },
      end() {
        sky.classList.remove("xm-fly");
        const k = dayKey(seasonDate());
        session.set("fv_xm_sleigh", k);
        local.set("fv_xm_check", k); // the sleigh replaces today's lights check
        const wasHidden = !gifts.dataset.g;
        applyGifts();
        if (wasHidden && gifts.dataset.g && !RM.matches && !focusRunning()) {
          gifts.classList.remove("xm-gift-pop");
          void gifts.offsetWidth;
          gifts.classList.add("xm-gift-pop");
        }
      },
    };
  }

  function strandItem() {
    return {
      strand: true,
      skip: () => earned() <= shown,
      play(finish) {
        const next = shown + 1;
        tree.dataset.new = String(next);
        wait(tree.querySelector(".xm-t-new"), 600, () => {
          shown = next;
          tree.dataset.lights = String(next);
          delete tree.dataset.new;
          if (next < 4) return finish();
          tree.classList.add("xm-star-pop");
          wait(tree.querySelector(".xm-t-star"), 1400, finish);
        });
      },
      end() {
        delete tree.dataset.new;
        shown = Math.max(shown, earned());
        tree.dataset.lights = String(shown);
        setTimeout(() => tree.classList.remove("xm-star-pop"), 1300);
      },
    };
  }

  /* ── gifts: 24 Dec evening/night one gift after the sleigh, 25 Dec three gifts (the sled track was cut, §15) ── */
  function applyGifts() {
    const d = seasonDate();
    let g = "";
    if (isDec(d, 25)) g = "3";
    else if (isDec(d, 24) && isNight() && (session.get("fv_xm_sleigh") === dayKey(d) || RM.matches)) g = "1";
    if (g) gifts.dataset.g = g;
    else delete gifts.dataset.g;
  }

  /* the day's scripted moment: sleigh on 24 Dec evening/night (once per app session), else the lights check */
  let planned = "";
  function planDaily() {
    const d = seasonDate(), k = dayKey(d);
    if (isDec(d, 24) && isNight() && session.get("fv_xm_sleigh") !== k) {
      if (planned === "sleigh" + k) return;
      planned = "sleigh" + k;
      enqueue(sleighItem());
    } else if (local.get("fv_xm_check") !== k && planned !== "check" + k && planned !== "sleigh" + k) {
      planned = "check" + k;
      enqueue(checkItem());
    }
  }

  /* ── toast last: once per season "It's snowing", on 24/25 Dec once a day "Merry Christmas" ── */
  let toastDone = false;
  function idle() { loadToast(); }
  function loadToast() {
    if (toastDone || typeof showToast !== "function") return;
    toastDone = true;
    const d = seasonDate(), yr = seasonYear(d), k = dayKey(d);
    if ((isDec(d, 24) || isDec(d, 25)) && local.get("fv_xm_merry") !== k) {
      local.set("fv_xm_merry", k);
      local.set("fv_season_seen", yr);
      showToast(COPY.MERRY, { holly: true, ms: 5000 });
    } else if (local.get("fv_season_seen") !== yr) {
      local.set("fv_season_seen", yr);
      showToast(COPY.SEASON_START, { holly: true, ms: 5000 });
    }
  }

  /* ── visibility: moments only play while the Home banner is on screen (not under the Quick Notes splash) ── */
  const splash = document.getElementById("notes-splash-overlay");
  const splashOpen = () => !!(splash && splash.classList.contains("open"));
  const setVisible = (v) => { visible = v && !document.hidden && !splashOpen(); pump(); };
  let inView = false;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((es) => { inView = es[es.length - 1].isIntersecting; setVisible(inView); }, { threshold: 0.35 }).observe(banner);
  } else {
    inView = true;
  }
  document.addEventListener("visibilitychange", () => setVisible(inView));
  if (splash) new MutationObserver(() => {
    setVisible(inView);
    if (!splashOpen() && !queue.length && !current) setTimeout(loadToast, 400);
  }).observe(splash, { attributes: true, attributeFilter: ["class"] });

  // Start (focus) mid-sequence: jump to the end states, keep only the toast
  const startBtn = document.getElementById("start-btn");
  if (startBtn) startBtn.addEventListener("click", () => setTimeout(() => { if (focusRunning()) skipAll(); }, 0));

  // midnight and time of day: drop waiting strands from yesterday, re-plan the daily moment, update gifts
  let today = dayKey(seasonDate());
  setInterval(() => {
    const k = dayKey(seasonDate());
    if (k !== today) {
      today = k;
      queue = queue.filter((i) => !i.strand);
      shown = earned();
      tree.dataset.lights = String(shown);
    }
    applyGifts();
    planDaily();
  }, 60000);

  /* ── start ── */
  applyGifts();
  if (firstOpen) enqueue(firstOpenItem());
  planDaily();
  setTimeout(() => { if (!queue.length && !current && !splashOpen()) loadToast(); }, 600);
  setTimeout(() => { if (!visible && !splashOpen()) loadToast(); }, 1800); // Home not in view (another page, scrolled down): no waiting
  setTimeout(() => { if (!splashOpen()) loadToast(); }, 8000); // left Home mid-sequence: show it anyway

  window.FVSeason = {
    /* returns the season toast text for a finished pomodoro (n = today's count) and queues the strand */
    onPomodoro(n) {
      setTimeout(() => { if (earned() > shown) enqueue(strandItem()); }, 700);
      return n <= 3 ? COPY.POMO_LIGHT : n === 4 ? COPY.POMO_STAR : COPY.POMO_DONE;
    },
    copy: (key) => COPY[key] || null,

    /* §10 task done (on check only): the box presses, the tick reveals left to right, 4 snow pixels pop out and fade */
    taskDone(id) {
      if (RM.matches) return; // reduced motion: the tick is simply there
      const cb = document.querySelector('#task-list .task-item[data-id="' + id + '"] .task-checkbox');
      if (!cb) return;
      cb.innerHTML = '<span class="xm-tick">' + cb.textContent + '</span><span class="xm-spark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
      cb.classList.add("xm-done-pop");
      setTimeout(() => { const sp = cb.querySelector(".xm-spark"); if (sp) sp.remove(); cb.classList.remove("xm-done-pop"); }, 420);
    },

    /* §10 flashcard round >= 80%: the score counts up (600ms, tabular digits, no layout shift) and the tree's gold star
       drops onto the results plaque and swings to rest. Reduced motion: final value + a static star. */
    roundDone(root, play) {
      const score = root && root.querySelector(".fc-score"), plaque = root && root.querySelector(".fc-plaque");
      const pct = score ? parseInt(score.textContent, 10) : 0;
      if (!score || !plaque || !(pct >= 80)) return;
      const star = document.createElement("span");
      star.className = "xm-fc-star";
      star.setAttribute("aria-hidden", "true");
      plaque.appendChild(star);
      if (!play || RM.matches) return; // a re-render keeps the star at rest
      star.classList.add("xm-drop");
      const t0 = performance.now();
      score.textContent = "0%";
      const tick = (now) => {
        const k = Math.min(1, (now - t0) / 600), e = 1 - Math.pow(1 - k, 3);
        score.textContent = Math.round(pct * e) + "%";
        if (k < 1 && score.isConnected) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    },
  };
})();
