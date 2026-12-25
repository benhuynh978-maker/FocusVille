/* ═══════════════════════════════════════════════
   FLASHCARDS — decks, study (flip) and quiz (multiple choice)
   · 100% private: everything lives in this browser's localStorage under
     "fv_flashcards_v1". Nothing is ever sent to a server.
   · Backup = Export / Import a JSON file (the only way to move or keep a
     copy outside the browser).
   · Spaced repetition: 5 Leitner boxes, a card comes back after
     0 / 1 / 3 / 7 / 14 days depending on its box.
   Depends on dashboard.js: showToast(), escHtml().
═══════════════════════════════════════════════ */
const Flashcards = {
  KEY: "fv_flashcards_v1",
  EXPORT_KEY: "fv_flashcards_last_export",
  DAY: 86400000,
  INTERVALS: [0, 1, 3, 7, 14], // days per box
  MAX_NAME: 60,
  MAX_TERM: 300,
  MAX_DEF: 600,

  data: { v: 1, decks: [] },
  root: null,
  view: "list", // list | deck | study | quiz | result
  deckId: null,
  creating: false, // new-deck form open
  renaming: false,
  editingCard: null,
  confirm: null, // id of a destructive button waiting for its second tap
  opts: { defFirst: false, shuffle: true },
  session: null,
  storageNote: "",
  saveFailed: false,

  /* ───────── persistence ───────── */
  uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "id-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
  },
  clip(v, max) {
    return String(v == null ? "" : v).trim().slice(0, max);
  },
  cleanCard(c) {
    const term = this.clip(c && c.term, this.MAX_TERM);
    const def = this.clip(c && c.def, this.MAX_DEF);
    if (!term || !def) return null;
    const box = Number.isInteger(c.box) && c.box >= 0 && c.box <= 4 ? c.box : 0;
    return {
      id: typeof c.id === "string" && c.id ? c.id : this.uid(),
      term,
      def,
      box,
      due: Number.isFinite(c.due) ? c.due : 0,
      right: Number.isInteger(c.right) && c.right > 0 ? c.right : 0,
      wrong: Number.isInteger(c.wrong) && c.wrong > 0 ? c.wrong : 0,
    };
  },
  cleanDeck(d) {
    const name = this.clip(d && d.name, this.MAX_NAME);
    if (!name) return null;
    const cards = (Array.isArray(d.cards) ? d.cards : [])
      .map((c) => this.cleanCard(c || {}))
      .filter(Boolean);
    return {
      id: typeof d.id === "string" && d.id ? d.id : this.uid(),
      name,
      created: Number.isFinite(d.created) ? d.created : Date.now(),
      cards,
    };
  },
  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.decks)) {
        this.data = {
          v: 1,
          decks: parsed.decks.map((d) => this.cleanDeck(d || {})).filter(Boolean),
        };
      }
    } catch {
      /* corrupt or blocked storage: start empty, never crash the page */
    }
  },
  save() {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(this.data));
      this.saveFailed = false;
    } catch {
      this.saveFailed = true;
      showToast("Couldn't save your decks (storage full or blocked). Export a backup!");
    }
  },

  /* ───────── helpers ───────── */
  deck() {
    return this.data.decks.find((d) => d.id === this.deckId) || null;
  },
  isDue(c) {
    return !c.due || c.due <= Date.now();
  },
  dueCards(deck) {
    return deck.cards.filter((c) => this.isDue(c));
  },
  shuffled(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },
  plural(n, word) {
    return `${n} ${word}${n === 1 ? "" : "s"}`;
  },
  setBox(card, box) {
    card.box = Math.max(0, Math.min(4, box));
    card.due = card.box === 0 ? 0 : Date.now() + this.INTERVALS[card.box] * this.DAY;
  },
  front(c) {
    return this.opts.defFirst ? c.def : c.term;
  },
  back(c) {
    return this.opts.defFirst ? c.term : c.def;
  },

  /* ───────── entry ───────── */
  onShow() {
    if (!this.root) return;
    this.view = this.deck() ? this.view : "list";
    if (this.view === "study" || this.view === "quiz" || this.view === "result") this.view = "deck";
    this.refreshStorageNote();
    this.render();
  },

  /* ───────── rendering ───────── */
  render() {
    const v = this.view;
    let html = "";
    if (v === "list") html = this.listHtml();
    else if (v === "deck") html = this.deckHtml();
    else if (v === "study") html = this.studyHtml();
    else if (v === "quiz") html = this.quizHtml();
    else if (v === "result") html = this.resultHtml();
    this.root.innerHTML = html;
    this.root.dataset.view = v;
    // Christmas (season-xmas.js): a round of 80% or more gets the gold star; the count-up and drop play once per round
    if (v === "result" && this.session && window.FVSeason && FVSeason.roundDone) {
      FVSeason.roundDone(this.root, !this.session.cheered);
      this.session.cheered = true;
    }
    // move focus where the user is working
    const auto = this.root.querySelector("[data-autofocus]");
    if (auto) auto.focus();
  },

  /* ----- deck list ----- */
  listHtml() {
    const decks = this.data.decks;
    const form = this.creating
      ? `<form class="fc-inline-form" data-form="new-deck">
           <label class="fc-label" for="fc-new-name">Deck name</label>
           <div class="fc-row">
             <input class="fc-input" id="fc-new-name" maxlength="${this.MAX_NAME}" placeholder="e.g. IELTS Vocabulary" autocomplete="off" data-autofocus required>
             <button class="fc-btn fc-btn-primary" type="submit">Create</button>
             <button class="fc-btn" type="button" data-act="cancel-new">Cancel</button>
           </div>
         </form>`
      : "";
    const cards = decks
      .map((d) => {
        const due = this.dueCards(d).length;
        const sub = d.cards.length
          ? `${this.plural(d.cards.length, "card")}${due ? ` · <b>${due} due</b>` : " · all caught up"}`
          : "No cards yet";
        return `<li><button type="button" class="fc-deck" data-act="open" data-id="${escHtml(d.id)}">
            <span class="fc-deck-name">${escHtml(d.name)}</span>
            <span class="fc-deck-sub">${sub}</span>
          </button></li>`;
      })
      .join("");
    const empty = decks.length
      ? ""
      : `<p class="fc-empty">No decks yet. Create one and add a few cards. Everything you make stays on this device.</p>`;
    return `
      <section class="fc-card-frame" aria-labelledby="fc-decks-h">
        <h2 class="fc-plaque" id="fc-decks-h">My decks</h2>
        <div class="fc-bar">
          <button type="button" class="fc-btn fc-btn-primary" data-act="new-deck">+ New deck</button>
        </div>
        ${form}
        ${empty}
        <ul class="fc-decks">${cards}</ul>
      </section>
      ${this.backupHtml()}`;
  },

  backupHtml() {
    const kb = Math.max(1, Math.round(JSON.stringify(this.data).length / 1024));
    const last = this.lastExport();
    return `
      <section class="fc-card-frame fc-backup" aria-labelledby="fc-bk-h">
        <h2 class="fc-plaque" id="fc-bk-h">Backup &amp; privacy</h2>
        <p class="fc-note">Your decks are saved <b>only in this browser on this device</b> (${kb} KB). Nothing is uploaded.
          Clearing site data, using a private window or switching browser would remove them, so keep a backup file.</p>
        <p class="fc-note" id="fc-storage-note">${escHtml(this.storageNote)}</p>
        <p class="fc-note">${last ? `Last backup: ${escHtml(last)}` : "You haven't made a backup yet."}</p>
        <div class="fc-row fc-wrap-row">
          <button type="button" class="fc-btn fc-btn-primary" data-act="export">Download backup</button>
          <button type="button" class="fc-btn" data-act="import">Restore from file</button>
          <button type="button" class="fc-btn" data-act="persist">Ask browser to keep my data</button>
          <input type="file" id="fc-import-file" accept="application/json,.json" hidden>
        </div>
      </section>`;
  },
  lastExport() {
    try {
      const t = parseInt(localStorage.getItem(this.EXPORT_KEY) || "", 10);
      return t ? new Date(t).toLocaleString() : "";
    } catch {
      return "";
    }
  },
  async refreshStorageNote() {
    let text = "";
    try {
      if (navigator.storage && navigator.storage.persisted) {
        const p = await navigator.storage.persisted();
        text = p
          ? "The browser has agreed to keep this data (it won't be cleared when space runs low)."
          : "The browser may remove this data if the device runs low on space. A backup file is the safe copy.";
      } else {
        text = "This browser can't promise to keep the data: keep a backup file.";
      }
    } catch {
      text = "";
    }
    this.storageNote = text;
    const el = document.getElementById("fc-storage-note");
    if (el) el.textContent = text;
  },

  /* ----- one deck ----- */
  deckHtml() {
    const d = this.deck();
    if (!d) return this.listHtml();
    const due = this.dueCards(d).length;
    const mastered = d.cards.filter((c) => c.box >= 3).length;
    const title = this.renaming
      ? `<form class="fc-inline-form" data-form="rename">
           <label class="fc-label" for="fc-rename">Deck name</label>
           <div class="fc-row">
             <input class="fc-input" id="fc-rename" maxlength="${this.MAX_NAME}" value="${escHtml(d.name)}" autocomplete="off" data-autofocus required>
             <button class="fc-btn fc-btn-primary" type="submit">Save</button>
             <button class="fc-btn" type="button" data-act="cancel-rename">Cancel</button>
           </div>
         </form>`
      : `<div class="fc-deck-head">
           <h2 class="fc-deck-title">${escHtml(d.name)}</h2>
           <button type="button" class="fc-btn fc-btn-sm" data-act="rename">Rename</button>
         </div>`;
    const can = d.cards.length > 0;
    const rows = d.cards.map((c, i) => this.cardRowHtml(c, i)).join("");
    const del = this.confirm === "del-deck";
    const rst = this.confirm === "reset";
    return `
      <p class="fc-crumb"><button type="button" class="fc-link" data-act="back">← All decks</button></p>
      <section class="fc-card-frame" aria-labelledby="fc-study-h">
        <h2 class="fc-plaque" id="fc-study-h">Practise</h2>
        ${title}
        <p class="fc-stats">${this.plural(d.cards.length, "card")} · ${due} due · ${mastered} learned</p>
        <div class="fc-row fc-wrap-row">
          <button type="button" class="fc-btn fc-btn-primary" data-act="study" ${can ? "" : "disabled"}>
            ${due ? `Study ${due} due` : "Study all"}</button>
          <button type="button" class="fc-btn" data-act="quiz" ${d.cards.length >= 2 ? "" : "disabled"}>Quiz</button>
        </div>
        <div class="fc-row fc-wrap-row fc-opts">
          <label class="fc-check"><input type="checkbox" data-opt="defFirst" ${this.opts.defFirst ? "checked" : ""}> Show definition first</label>
          <label class="fc-check"><input type="checkbox" data-opt="shuffle" ${this.opts.shuffle ? "checked" : ""}> Shuffle</label>
        </div>
        ${can ? "" : `<p class="fc-note">Add at least 1 card to study, and 2 to take a quiz.</p>`}
      </section>

      <section class="fc-card-frame" aria-labelledby="fc-cards-h">
        <h2 class="fc-plaque" id="fc-cards-h">Cards</h2>
        <form class="fc-add" data-form="add-card">
          <div class="fc-add-fields">
            <div>
              <label class="fc-label" for="fc-term">Term</label>
              <input class="fc-input" id="fc-term" maxlength="${this.MAX_TERM}" autocomplete="off" required>
            </div>
            <div>
              <label class="fc-label" for="fc-def">Definition</label>
              <input class="fc-input" id="fc-def" maxlength="${this.MAX_DEF}" autocomplete="off" required>
            </div>
          </div>
          <button class="fc-btn fc-btn-primary" type="submit">Add card</button>
        </form>
        <details class="fc-bulk">
          <summary>Paste many cards at once</summary>
          <p class="fc-note">One card per line. Separate term and definition with a Tab or with " - " (space, dash, space).</p>
          <label class="fc-label" for="fc-bulk-text">Cards</label>
          <textarea class="fc-input fc-textarea" id="fc-bulk-text" rows="6" placeholder="hello - xin chào&#10;thank you - cảm ơn"></textarea>
          <button type="button" class="fc-btn" data-act="bulk-add">Add these cards</button>
        </details>
        <ul class="fc-cards">${rows || `<li class="fc-empty">No cards yet.</li>`}</ul>
      </section>

      <section class="fc-card-frame fc-danger" aria-label="Deck options">
        <div class="fc-row fc-wrap-row">
          <button type="button" class="fc-btn" data-act="reset" ${can ? "" : "disabled"}>${rst ? "Tap again to reset progress" : "Reset progress"}</button>
          <button type="button" class="fc-btn fc-btn-danger" data-act="del-deck">${del ? "Tap again to delete this deck" : "Delete deck"}</button>
        </div>
      </section>`;
  },
  cardRowHtml(c, i) {
    if (this.editingCard === c.id) {
      return `<li class="fc-cardrow is-editing"><form class="fc-edit" data-form="edit-card" data-id="${escHtml(c.id)}">
          <label class="fc-label" for="fc-e-term">Term</label>
          <input class="fc-input" id="fc-e-term" maxlength="${this.MAX_TERM}" value="${escHtml(c.term)}" required data-autofocus>
          <label class="fc-label" for="fc-e-def">Definition</label>
          <input class="fc-input" id="fc-e-def" maxlength="${this.MAX_DEF}" value="${escHtml(c.def)}" required>
          <div class="fc-row">
            <button class="fc-btn fc-btn-primary fc-btn-sm" type="submit">Save</button>
            <button class="fc-btn fc-btn-sm" type="button" data-act="cancel-edit">Cancel</button>
          </div></form></li>`;
    }
    return `<li class="fc-cardrow">
        <span class="fc-cardnum">${i + 1}</span>
        <span class="fc-cardtext"><b>${escHtml(c.term)}</b><span>${escHtml(c.def)}</span></span>
        <span class="fc-box" title="Learning box ${c.box + 1} of 5" aria-label="Learning box ${c.box + 1} of 5">${"■".repeat(c.box + 1)}${"□".repeat(4 - c.box)}</span>
        <button type="button" class="fc-btn fc-btn-sm" data-act="edit" data-id="${escHtml(c.id)}" aria-label="Edit ${escHtml(c.term)}">Edit</button>
        <button type="button" class="fc-btn fc-btn-sm fc-btn-danger" data-act="del-card" data-id="${escHtml(c.id)}" aria-label="Delete ${escHtml(c.term)}">Delete</button>
      </li>`;
  },

  /* ----- study (flip cards) ----- */
  startStudy(ids) {
    const d = this.deck();
    if (!d) return;
    let cards = ids
      ? d.cards.filter((c) => ids.includes(c.id))
      : this.dueCards(d).length
        ? this.dueCards(d)
        : d.cards;
    if (this.opts.shuffle) cards = this.shuffled(cards);
    this.session = {
      kind: "study",
      total: cards.length,
      queue: cards.map((c) => c.id),
      flipped: false,
      firstTry: 0,
      failed: new Set(),
      requeued: {},
      known: new Set(),
      missed: [],
    };
    this.view = "study";
    this.render();
  },
  studyHtml() {
    const s = this.session;
    const d = this.deck();
    if (!s || !d || !s.queue.length) return this.resultHtml();
    const c = d.cards.find((x) => x.id === s.queue[0]);
    if (!c) return this.resultHtml();
    const done = s.known.size;
    const pct = Math.round((done / s.total) * 100);
    return `
      <p class="fc-crumb"><button type="button" class="fc-link" data-act="exit">← Back to deck</button></p>
      <section class="fc-card-frame fc-play" aria-label="Study">
        <p class="fc-progress" aria-live="polite">${done} of ${s.total} learned · ${s.queue.length} left in this round</p>
        <div class="fc-bar-track" aria-hidden="true"><span style="width:${pct}%"></span></div>
        <button type="button" class="fc-flip ${s.flipped ? "is-flipped" : ""}" data-act="flip" aria-label="${s.flipped ? "Showing the answer. Press to flip back" : "Showing the question. Press to reveal the answer"}">
          <span class="fc-face fc-face-front" ${s.flipped ? 'aria-hidden="true"' : ""}>
            <span class="fc-face-tag">${this.opts.defFirst ? "Definition" : "Term"}</span>
            <span class="fc-face-text">${escHtml(this.front(c))}</span>
          </span>
          <span class="fc-face fc-face-back" ${s.flipped ? "" : 'aria-hidden="true"'}>
            <span class="fc-face-tag">${this.opts.defFirst ? "Term" : "Definition"}</span>
            <span class="fc-face-text">${escHtml(this.back(c))}</span>
          </span>
        </button>
        <p class="fc-hint">Space flips the card${s.flipped ? ", ← still learning, → got it" : ""}</p>
        <div class="fc-row fc-grade">
          <button type="button" class="fc-btn" data-act="again" ${s.flipped ? "" : "disabled"}>Still learning</button>
          <button type="button" class="fc-btn fc-btn-primary" data-act="known" ${s.flipped ? "" : "disabled"}>Got it</button>
        </div>
      </section>`;
  },
  // Flip in place (no re-render) so the CSS turn animation can play.
  flip(focus = true) {
    const s = this.session;
    if (!s) return;
    s.flipped = !s.flipped;
    const f = this.root.querySelector(".fc-flip");
    if (!f) {
      this.render();
      return;
    }
    f.classList.toggle("is-flipped", s.flipped);
    f.setAttribute(
      "aria-label",
      s.flipped ? "Showing the answer. Press to flip back" : "Showing the question. Press to reveal the answer",
    );
    const front = f.querySelector(".fc-face-front");
    const back = f.querySelector(".fc-face-back");
    if (front) front.setAttribute("aria-hidden", s.flipped ? "true" : "false");
    if (back) back.setAttribute("aria-hidden", s.flipped ? "false" : "true");
    this.root.querySelectorAll(".fc-grade .fc-btn").forEach((b) => (b.disabled = !s.flipped));
    const hint = this.root.querySelector(".fc-hint");
    if (hint) hint.textContent = s.flipped ? "Space flips the card, ← still learning, → got it" : "Space flips the card";
    if (focus) f.focus();
  },
  grade(knew) {
    const s = this.session;
    const d = this.deck();
    if (!s || !d || !s.flipped || !s.queue.length) return;
    const id = s.queue.shift();
    const c = d.cards.find((x) => x.id === id);
    if (c) {
      if (knew) {
        this.setBox(c, s.failed.has(id) ? 1 : c.box + 1);
        c.right += 1;
        s.known.add(id);
        if (!s.failed.has(id)) s.firstTry += 1;
      } else {
        this.setBox(c, 0);
        c.wrong += 1;
        s.failed.add(id);
        if (!s.missed.includes(id)) s.missed.push(id);
        // bring it back later in this round (at most twice)
        s.requeued[id] = (s.requeued[id] || 0) + 1;
        if (s.requeued[id] <= 2) s.queue.push(id);
        else s.known.add(id);
      }
    }
    s.flipped = false;
    this.save();
    if (!s.queue.length) this.view = "result";
    this.render();
    const f = this.root.querySelector(".fc-flip");
    if (f) f.focus();
  },

  /* ----- quiz (multiple choice) ----- */
  startQuiz(ids) {
    const d = this.deck();
    if (!d || d.cards.length < 2) return;
    let cards = ids ? d.cards.filter((c) => ids.includes(c.id)) : d.cards.slice();
    if (this.opts.shuffle) cards = this.shuffled(cards);
    this.session = {
      kind: "quiz",
      total: cards.length,
      ids: cards.map((c) => c.id),
      i: 0,
      score: 0,
      picked: null,
      options: null,
      missed: [],
    };
    this.view = "quiz";
    this.buildOptions();
    this.render();
  },
  buildOptions() {
    const s = this.session;
    const d = this.deck();
    const c = d.cards.find((x) => x.id === s.ids[s.i]);
    const answer = this.back(c);
    const others = this.shuffled(
      d.cards.filter((x) => x.id !== c.id && this.back(x) !== answer),
    );
    const seen = new Set([answer]);
    const picks = [];
    for (const o of others) {
      const text = this.back(o);
      if (!seen.has(text)) {
        seen.add(text);
        picks.push(text);
      }
      if (picks.length === 3) break;
    }
    s.options = this.shuffled([answer, ...picks]);
    s.answer = answer;
  },
  quizHtml() {
    const s = this.session;
    const d = this.deck();
    if (!s || !d) return this.listHtml();
    const c = d.cards.find((x) => x.id === s.ids[s.i]);
    if (!c) return this.resultHtml();
    const answered = s.picked !== null;
    const opts = s.options
      .map((o, i) => {
        let cls = "fc-opt";
        if (answered) {
          if (o === s.answer) cls += " is-right";
          else if (o === s.picked) cls += " is-wrong";
        }
        return `<li><button type="button" class="${cls}" data-act="pick" data-i="${i}" ${answered ? "disabled" : ""}>${escHtml(o)}</button></li>`;
      })
      .join("");
    const verdict = answered
      ? s.picked === s.answer
        ? `<p class="fc-verdict is-right" role="status">Correct!</p>`
        : `<p class="fc-verdict is-wrong" role="status">Not quite. The answer is: ${escHtml(s.answer)}</p>`
      : "";
    const last = s.i === s.total - 1;
    return `
      <p class="fc-crumb"><button type="button" class="fc-link" data-act="exit">← Back to deck</button></p>
      <section class="fc-card-frame fc-play" aria-label="Quiz">
        <p class="fc-progress" aria-live="polite">Question ${s.i + 1} of ${s.total} · ${s.score} correct</p>
        <div class="fc-bar-track" aria-hidden="true"><span style="width:${Math.round((s.i / s.total) * 100)}%"></span></div>
        <div class="fc-question">
          <span class="fc-face-tag">${this.opts.defFirst ? "Definition" : "Term"}</span>
          <span class="fc-face-text">${escHtml(this.front(c))}</span>
        </div>
        <ul class="fc-opts-list">${opts}</ul>
        ${verdict}
        ${answered ? `<div class="fc-row"><button type="button" class="fc-btn fc-btn-primary" data-act="next" data-autofocus>${last ? "See results" : "Next"}</button></div>` : ""}
      </section>`;
  },
  pick(i) {
    const s = this.session;
    const d = this.deck();
    if (!s || s.picked !== null) return;
    const chosen = s.options[i];
    s.picked = chosen;
    const c = d.cards.find((x) => x.id === s.ids[s.i]);
    if (chosen === s.answer) {
      s.score += 1;
      if (c) c.right += 1;
    } else {
      if (c) {
        c.wrong += 1;
        this.setBox(c, 0);
      }
      s.missed.push(s.ids[s.i]);
    }
    this.save();
    this.render();
  },
  nextQuestion() {
    const s = this.session;
    if (!s || s.picked === null) return;
    s.i += 1;
    s.picked = null;
    if (s.i >= s.total) {
      this.view = "result";
    } else {
      this.buildOptions();
    }
    this.render();
  },

  /* ----- result ----- */
  resultHtml() {
    const s = this.session;
    const d = this.deck();
    if (!s || !d) return this.listHtml();
    const quiz = s.kind === "quiz";
    const good = quiz ? s.score : s.firstTry;
    const pct = s.total ? Math.round((good / s.total) * 100) : 0;
    const missed = (s.missed || [])
      .map((id) => d.cards.find((c) => c.id === id))
      .filter(Boolean);
    const list = missed.length
      ? `<h3 class="fc-sub">To review (${missed.length})</h3>
         <ul class="fc-cards">${missed
           .map(
             (c) =>
               `<li class="fc-cardrow"><span class="fc-cardtext"><b>${escHtml(c.term)}</b><span>${escHtml(c.def)}</span></span></li>`,
           )
           .join("")}</ul>`
      : `<p class="fc-note">Nothing missed. Nice work!</p>`;
    return `
      <p class="fc-crumb"><button type="button" class="fc-link" data-act="exit">← Back to deck</button></p>
      <section class="fc-card-frame fc-play" aria-labelledby="fc-res-h">
        <h2 class="fc-plaque" id="fc-res-h">${quiz ? "Quiz finished" : "Round finished"}</h2>
        <p class="fc-score">${pct}%</p>
        <p class="fc-stats">${good} of ${s.total} ${quiz ? "correct" : "right on the first try"}</p>
        ${list}
        <div class="fc-row fc-wrap-row">
          ${missed.length ? `<button type="button" class="fc-btn fc-btn-primary" data-act="retry">Practise missed cards</button>` : ""}
          <button type="button" class="fc-btn" data-act="exit">Back to deck</button>
        </div>
      </section>`;
  },

  /* ───────── deck / card operations ───────── */
  createDeck(name) {
    const clean = this.clip(name, this.MAX_NAME);
    if (!clean) return;
    const deck = { id: this.uid(), name: clean, created: Date.now(), cards: [] };
    this.data.decks.unshift(deck);
    this.save();
    this.creating = false;
    this.deckId = deck.id;
    this.view = "deck";
    this.requestPersistOnce();
    this.render();
    const t = document.getElementById("fc-term");
    if (t) t.focus();
  },
  addCard(term, def) {
    const d = this.deck();
    if (!d) return false;
    const card = this.cleanCard({ term, def });
    if (!card) return false;
    d.cards.push(card);
    this.save();
    return true;
  },
  parseBulk(text) {
    const out = [];
    String(text || "")
      .split(/\r?\n/)
      .forEach((line) => {
        if (!line.trim()) return;
        let parts = line.split("\t");
        if (parts.length < 2) parts = line.split(" - ");
        if (parts.length < 2) return;
        const term = parts.shift();
        out.push({ term, def: parts.join(" - ") });
      });
    return out;
  },
  async requestPersistOnce() {
    // Ask the browser (silently, no prompt in most cases) not to evict our data.
    try {
      if (navigator.storage && navigator.storage.persist && !(await navigator.storage.persisted())) {
        await navigator.storage.persist();
      }
    } catch {}
    this.refreshStorageNote();
  },

  /* ───────── backup ───────── */
  exportJson() {
    const payload = { app: "FocusVille", kind: "flashcards", version: 1, exported: new Date().toISOString(), decks: this.data.decks };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `focusville-flashcards-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    try {
      localStorage.setItem(this.EXPORT_KEY, String(Date.now()));
    } catch {}
    showToast("Backup downloaded");
    this.render();
  },
  importJson(file) {
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) {
      showToast("That file is too big to be a flashcard backup");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const list = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.decks) ? parsed.decks : null;
        if (!list) throw new Error("no decks");
        const have = new Set(this.data.decks.map((d) => d.id));
        let added = 0;
        let cards = 0;
        list.forEach((raw) => {
          const d = this.cleanDeck(raw || {});
          if (!d) return;
          if (have.has(d.id)) d.id = this.uid(); // keep both copies instead of overwriting
          have.add(d.id);
          this.data.decks.push(d);
          added += 1;
          cards += d.cards.length;
        });
        if (!added) throw new Error("empty");
        this.save();
        showToast(`Restored ${this.plural(added, "deck")} (${this.plural(cards, "card")})`);
        this.render();
      } catch {
        showToast("That doesn't look like a FocusVille flashcard backup");
      }
    };
    reader.onerror = () => showToast("Couldn't read that file");
    reader.readAsText(file);
  },

  /* ───────── events ───────── */
  bind() {
    this.root.addEventListener("click", (e) => this.onClick(e));
    this.root.addEventListener("submit", (e) => this.onSubmit(e));
    this.root.addEventListener("change", (e) => {
      const o = e.target.closest && e.target.closest("[data-opt]");
      if (o) this.opts[o.dataset.opt] = o.checked;
      if (e.target.id === "fc-import-file") {
        this.importJson(e.target.files && e.target.files[0]);
        e.target.value = "";
      }
    });
    document.addEventListener("keydown", (e) => this.onKey(e));
  },
  onSubmit(e) {
    const form = e.target.closest("[data-form]");
    if (!form) return;
    e.preventDefault();
    const kind = form.dataset.form;
    if (kind === "new-deck") {
      this.createDeck(form.querySelector("input").value);
    } else if (kind === "rename") {
      const d = this.deck();
      const name = this.clip(form.querySelector("input").value, this.MAX_NAME);
      if (d && name) {
        d.name = name;
        this.save();
      }
      this.renaming = false;
      this.render();
    } else if (kind === "add-card") {
      const t = form.querySelector("#fc-term");
      const f = form.querySelector("#fc-def");
      if (this.addCard(t.value, f.value)) {
        this.render();
        const nt = document.getElementById("fc-term");
        if (nt) nt.focus(); // fast entry: straight back to the next term
      } else {
        showToast("Fill in both the term and the definition");
      }
    } else if (kind === "edit-card") {
      const d = this.deck();
      const c = d && d.cards.find((x) => x.id === form.dataset.id);
      const term = this.clip(form.querySelector("#fc-e-term").value, this.MAX_TERM);
      const def = this.clip(form.querySelector("#fc-e-def").value, this.MAX_DEF);
      if (c && term && def) {
        c.term = term;
        c.def = def;
        this.save();
      }
      this.editingCard = null;
      this.render();
    }
  },
  onClick(e) {
    const btn = e.target.closest("[data-act]");
    if (!btn || btn.disabled) return;
    const act = btn.dataset.act;
    const d = this.deck();
    // any click other than the confirm button itself cancels a pending confirm
    const pending = this.confirm;
    if (act !== pending) this.confirm = null;

    switch (act) {
      case "new-deck":
        this.creating = true;
        this.render();
        break;
      case "cancel-new":
        this.creating = false;
        this.render();
        break;
      case "open":
        this.deckId = btn.dataset.id;
        this.view = "deck";
        this.renaming = false;
        this.editingCard = null;
        this.render();
        break;
      case "back":
        this.view = "list";
        this.deckId = null;
        this.renaming = false;
        this.editingCard = null;
        this.render();
        break;
      case "exit":
        this.view = "deck";
        this.session = null;
        this.render();
        break;
      case "rename":
        this.renaming = true;
        this.render();
        break;
      case "cancel-rename":
        this.renaming = false;
        this.render();
        break;
      case "edit":
        this.editingCard = btn.dataset.id;
        this.render();
        break;
      case "cancel-edit":
        this.editingCard = null;
        this.render();
        break;
      case "del-card":
        if (d) {
          d.cards = d.cards.filter((c) => c.id !== btn.dataset.id);
          this.save();
          this.render();
        }
        break;
      case "bulk-add": {
        const ta = document.getElementById("fc-bulk-text");
        const items = this.parseBulk(ta ? ta.value : "");
        let n = 0;
        items.forEach((it) => {
          if (this.addCard(it.term, it.def)) n += 1;
        });
        showToast(n ? `Added ${this.plural(n, "card")}` : "No cards found. Use a Tab or ' - ' between term and definition");
        if (n) this.render();
        break;
      }
      case "reset":
      case "del-deck":
        if (pending === act && d) {
          this.confirm = null;
          if (act === "reset") {
            d.cards.forEach((c) => {
              c.box = 0;
              c.due = 0;
              c.right = 0;
              c.wrong = 0;
            });
            this.save();
            showToast("Progress reset");
          } else {
            this.data.decks = this.data.decks.filter((x) => x.id !== d.id);
            this.save();
            this.deckId = null;
            this.view = "list";
            showToast("Deck deleted");
          }
        } else {
          this.confirm = act;
        }
        this.render();
        break;
      case "study":
        this.startStudy();
        break;
      case "quiz":
        this.startQuiz();
        break;
      case "flip":
        this.flip();
        break;
      case "known":
        this.grade(true);
        break;
      case "again":
        this.grade(false);
        break;
      case "pick":
        this.pick(parseInt(btn.dataset.i, 10));
        break;
      case "next":
        this.nextQuestion();
        break;
      case "retry": {
        const ids = this.session ? this.session.missed.slice() : [];
        if (this.session && this.session.kind === "quiz") {
          if (ids.length >= 2) this.startQuiz(ids);
          else this.startStudy(ids);
        } else this.startStudy(ids);
        break;
      }
      case "export":
        this.exportJson();
        break;
      case "import": {
        const f = document.getElementById("fc-import-file");
        if (f) f.click();
        break;
      }
      case "persist":
        this.askPersist();
        break;
    }
  },
  async askPersist() {
    try {
      if (!(navigator.storage && navigator.storage.persist)) {
        showToast("This browser can't do that. Please download a backup instead.");
        return;
      }
      const ok = await navigator.storage.persist();
      showToast(ok ? "The browser will keep your decks" : "The browser didn't agree. Please download a backup.");
    } catch {
      showToast("Couldn't ask the browser. Please download a backup.");
    }
    this.refreshStorageNote();
  },
  onKey(e) {
    const page = document.getElementById("page-flashcards");
    if (!page || !page.classList.contains("active") || !this.session) return;
    if (this.view !== "study") return;
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
    if (e.code === "Space") {
      // On a focused button the browser already "clicks" it with Space.
      if (t && t.closest && t.closest("button")) return;
      e.preventDefault();
      this.flip(false);
    } else if (e.code === "ArrowRight") {
      e.preventDefault();
      this.grade(true);
    } else if (e.code === "ArrowLeft") {
      e.preventDefault();
      this.grade(false);
    }
  },

  init() {
    this.root = document.getElementById("fc-root");
    if (!this.root) return;
    this.load();
    this.bind();
    this.render();
  },
};
Flashcards.init();
