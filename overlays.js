// ============================================================
//  FICHIER : overlays-manager.js
//  Rôle : menu principal et overlays (sourates, juz / hizbs, signets,
//         khatm, tajweed, à propos, sauvegarde, aller à un verset / page)
//
//  SOMMAIRE (sections de la classe OverlayManager)
//    1. Cache des éléments
//    2. Chargement à la demande
//    3. Écouteurs d'événements
//    4. Menu principal
//    5. Overlay des sourates
//    6. Fiche d'information d'une sourate
//    7. Overlay des juz et hizbs
//    8. Overlay des signets, dialogues, export et import
//    9. Overlay du khatm
//   10. Overlay du tajweed
//   11. À propos, partage et sauvegarde
//   12. Overlay « aller à » (verset ou page)
//   13. Gestion générale des overlays
// ============================================================

const hasNativeShare = () => typeof cordova !== "undefined" && !!window.plugins?.socialsharing;

class OverlayManager {
  // ---------- Constructeur ----------

  constructor() {
    // --- Gestion globale de la classe ---
    this.config = {};
    this.elements = {};
    this.overlays = {};
    this.currentOverlay = null;
    this._stack = []; // écrans ouverts, du plus ancien au plus récent
    this._closeDialog = null; // ferme la boîte de dialogue ouverte (Retour / Échap)

    // --- Overlay des Sourates / Juz ---
    this.surahsInfo = null;
    this.currentSurahInfoId = null;
    this._surahInfoKeyHandler = null;
    this._surahInfoSwipeInitialized = false;

    // --- Overlay des Signets ---
    this.editingBookmarkId = null;
    this.bookmarkFormInput = null;
    this.bookmarkFormButton = null;
    this.bookmarkFormCancel = null;

    // --- Overlay Tafsir ---
    this._tafsirSavedPage = null;

    // --- Overlay Sauvegarde ---
    this._backupBound = false;
  }

  // Écrans « enfants » : ils s'empilent sur leur parent au lieu de le remplacer
  _parents = {
    surahInfo: ["surahs"],
    backup: ["settings"],
    about: ["settings"],
    offline: ["audio", "memorize", "settings"],
  };

  _overlayConfig = {
    surahs: {
      element: "surahsOverlay",
      closeBtn: "closeSurahsBtn",
      content: "surahsList",
    },
    surahInfo: {
      element: "surahInfoOverlay",
      closeBtn: "closeSurahInfoBtn",
      content: "surahInfoContent",
    },
    juzHizb: {
      element: "juzHizbOverlay",
      closeBtn: "closeJuzHizbBtn",
      content: "juzHizbList",
    },
    bookmarks: {
      element: "bookmarksOverlay",
      closeBtn: "closeBookmarksBtn",
      content: "bookmarksList",
    },
    goTo: {
      element: "pageInputOverlay",
      closeBtn: "closePageInputBtn",
      content: "goToContent",
    },
    audio: {
      element: "audioOverlay",
      closeBtn: "closeAudioBtn",
      content: "audioContentContainer",
    },
    offline: {
      element: "offlineOverlay",
      closeBtn: "closeOfflineBtn",
      content: "offlineContent",
    },
    memorize: {
      element: "memorizeOverlay",
      closeBtn: "closeMemorizeBtn",
      content: "memorizeContent",
    },
    search: {
      element: "searchOverlay",
      closeBtn: "closeSearchBtn",
      content: "searchContentContainer",
    },
    tafsir: {
      element: "tafsirOverlay",
      closeBtn: "closeTafsirBtn",
      content: "tafsirContentContainer",
    },
    tajweed: {
      element: "tajweedOverlay",
      closeBtn: "closeTajweedBtn",
      content: "tajweedRulesContent",
    },
    khatm: {
      element: "khatmOverlay",
      closeBtn: "closeKhatmBtn",
      content: "khatmContent",
    },
    stats: {
      element: "statsOverlay",
      closeBtn: "closeStatsBtn",
      content: "statsContent",
    },
    backup: {
      element: "backupOverlay",
      closeBtn: "closeBackupBtn",
    },
    about: {
      element: "aboutOverlay",
      closeBtn: "closeAboutBtn",
      content: "aboutContent",
    },
  };

  // ---------- Initialisation ----------

  init(config = {}) {
    Object.assign(this.config, config);
    this.cacheElements();
    this.setupEventListeners();
    return this;
  }

  getCurrentPage() {
    return (
      window.quranApp?.getCurrentPage?.() ||
      window.quranReader?.getCurrentPage?.() ||
      1
    );
  }

  getDefaultBookmarkName(page) {
    const pageData = window.quranCalculator?.getPageData(page);
    if (pageData && pageData.surah) {
      return `سورة ${pageData.surah.name}`;
    }
    return `صفحة ${page}`;
  }

  // ---------- Helpers privés ----------

  _openMenuOverlay(name, prepareFn) {
    this.closeMenu();
    const overlay = this.lazyLoadOverlay(name);
    if (!overlay?.element) return null;
    if (prepareFn) prepareFn(overlay);
    this.showOverlay(name);
    return overlay;
  }

  _makeBookmarkIconBtn(cls, title, text, id) {
    const btn = AppUtils.el("button", `action-icon bordered ${cls}`, text);
    btn.dataset.id = id;
    btn.title = title;
    return btn;
  }

  async _confirmAndRefresh(message, actionFn, successMsg) {
    const confirmed = await this.showConfirm(message);
    if (confirmed && actionFn()) {
      window.quranApp.showToast(successMsg);
      this.refreshBookmarksDisplay();
    }
  }

  // ---------- 1. Cache des éléments ----------

  cacheElements() {
    this.elements = {
      menuOverlay: document.getElementById("menuOverlay"),
      menuBtn: document.getElementById("menuBtn"),
      closeMenuBtn: document.getElementById("closeMenuBtn"),
      surahsBtn: document.getElementById("surahsBtn"),
      juzHizbBtn: document.getElementById("juzHizbBtn"),
      goToBtn: document.getElementById("goToBtn"),
      bookmarksBtn: document.getElementById("bookmarksBtn"),
      statsBtn: document.getElementById("statsBtn"),
      audioBtn: document.getElementById("audioBtn"),
      memorizeBtn: document.getElementById("memorizeBtn"),
      searchBtn: document.getElementById("searchBtn"),
      tafsirBtn: document.getElementById("tafsirBtn"),
      tajweedBtn: document.getElementById("tajweedBtn"),
      khatmBtn: document.getElementById("khatmBtn"),
      settingsBtn: document.getElementById("settingsBtn"),
    };
  }

  // ---------- 2. Chargement à la demande ----------

  lazyLoadOverlay(name) {
    if (this.overlays[name]) {
      return this.overlays[name];
    }
    const config = this._overlayConfig[name];
    if (!config) return null;
    const overlay = {};
    for (const [key, id] of Object.entries(config)) {
      overlay[key] = document.getElementById(id);
    }
    this.overlays[name] = overlay;
    this.setupOverlayEventListeners(name);
    return overlay;
  }

  // ---------- 3. Écouteurs d'événements ----------

  _on(el, type, handler) {
    if (el) el.addEventListener(type, handler);
  }

  setupEventListeners() {
    const { menuOverlay, menuBtn, closeMenuBtn } = this.elements;
    this._on(menuOverlay, "click", (e) => {
      if (e.target === menuOverlay) this.closeMenu();
    });
    this._on(menuBtn, "click", () => this.showMenu());
    this._on(closeMenuBtn, "click", () => this.closeMenu());
    this.setupMenuButtons();
    const search = document.getElementById("surahSearchInput");
    this._on(search, "input", () => this.filterSurahs(search.value));
    this._on(search, "keydown", (e) => { if (e.key === "Enter") search.blur(); });
    this._on(document, "keydown", (e) => {
      if (e.key === "Escape") window.quranApp?.handleBack?.();
    });
  }

  setupMenuButtons() {
    const e = this.elements;
    this._on(e.surahsBtn, "click", () => this.showSurahs());
    this._on(e.juzHizbBtn, "click", () => this.showJuzHizb());
    this._on(e.goToBtn, "click", () => this.showPageInputDialog());
    this._on(e.bookmarksBtn, "click", () => this.showBookmarks());
    this._on(e.statsBtn, "click", () => window.statsManager?.showOverlay());
    this._on(e.audioBtn, "click", () => window.quranAudioPlayer?.showOverlay());
    this._on(e.memorizeBtn, "click", () => { this.closeMenu(); window.quranAudioPlayer?.openMemorize(); });
    this._on(e.searchBtn, "click", () => window.tafsirManager?.showSearchOverlay());
    this._on(e.tafsirBtn, "click", () => window.tafsirManager?.showTafsirOverlay());
    this._on(e.tajweedBtn, "click", () => this.showTajweed());
    this._on(e.khatmBtn, "click", () => this.showKhatm());
    this._on(e.settingsBtn, "click", () => this.showSettings?.());
  }

  setupOverlayEventListeners(name) {
    const overlay = this.overlays[name];
    if (!overlay) return;
    this._on(overlay.closeBtn, "click", () => this.closeOverlay(name));
    this._on(overlay.element, "click", (e) => {
      if (e.target === overlay.element) this.closeOverlay(name);
    });
  }

  // ---------- 4. Menu principal ----------

  showMenu() {
    this.toggleMenuOverlay(true);
  }

  toggleMenuOverlay(show) {
    const menu = this.elements.menuOverlay;
    if (!menu) return;
    menu.classList.toggle("show", show);
    document.body.style.overflow = show ? "hidden" : "";
    AppUtils.emit(APP_EVENTS.menuToggle, { isOpen: show });
  }

  closeMenu() {
    this.toggleMenuOverlay(false);
  }

  // ---------- 5. Overlay des sourates ----------

  showSurahs() {
    const search = document.getElementById("surahSearchInput");
    if (search) search.value = "";
    this._openMenuOverlay("surahs", () => this.renderSurahsList(true));
  }

  filterSurahs(raw = "") {
    const container = this.overlays.surahs?.content;
    const calc = window.quranCalculator;
    if (!container || !calc) return;
    const norm = (t) =>
      (window.tafsirManager?.normalizeArabic?.(t) ?? String(t ?? ""))
        .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
        .replace(/^سوره\s+/, "")
        .trim();
    const q = norm(String(raw).replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)));
    const isNumber = /^\d+$/.test(q);
    let shown = 0;
    container.querySelectorAll(".item-surah").forEach((el) => {
      const id = Number(el.dataset.surahId);
      const ok = !q || (isNumber ? String(id).startsWith(String(Number(q))) : norm(calc.getSurah(id)?.name).includes(q));
      el.style.display = ok ? "" : "none";
      if (ok && el.closest(".surah-section-all")) shown++;
    });
    const pinned = container.querySelector(".surah-section-pinned");
    if (pinned) pinned.style.display = q ? "none" : "";
    let empty = container.querySelector(".surah-empty");
    if (!empty) empty = container.appendChild(AppUtils.el("div", "surah-empty", "لا توجد نتائج"));
    empty.style.display = q && !shown ? "" : "none";
    if (q) container.scrollTop = 0;
  }

  _createSurahItem(surah, isPinned, bookmarkedSurahIds, khatmaSurahId = null) {
    const R = ListItemRenderer;
    const container = R.createContainer("surah", surah.s_id);
    const calc = window.quranCalculator;
    const juzStarts = calc.getJuzStartsForSurah(surah.s_id);

    // Grille : 2 lignes × 7 colonnes (RTL)
    const grid = AppUtils.el("div", "surah-grid");
    const cell = (cls, html = "") => {
      const div = AppUtils.el("div", `g-col ${cls}`);
      if (html) div.innerHTML = html;
      return div;
    };

    // Col 1 — épingle (fusion des 2 lignes)
    const pinBtn = AppUtils.el(
      "button",
      `g-col g-pin action-icon pin-btn surah-pin ${isPinned ? "pinned" : ""}`,
      isPinned ? "💫" : "📌",
    );
    pinBtn.dataset.surahId = surah.s_id;
    pinBtn.classList.add(`book-${calc.getBookForSurah(surah.s_id)}`);

    // Col 2 — numéro
    const badge = R.createBadge(String(surah.s_id));
    badge.classList.add("g-col", "g-badge");

    // Col 2 ligne 2 — bouton info (sous le badge)
    const infoCell = cell("g-info");
    const infoBtn = AppUtils.el("button", "action-icon info-btn surah-info", "ℹ️");
    infoBtn.dataset.surahId = surah.s_id;
    infoCell.appendChild(infoBtn);

    // Col 3 — nom en calligraphie (Ligne 1) + révélation et ordre (Ligne 2)
    const nameCell = cell("g-name");
    nameCell.appendChild(
      AppUtils.el("span", "surah-calligraphy", "\uE000")
    );
    nameCell.appendChild(
      AppUtils.el("span", "surah-calligraphy", `surah${AppUtils.pad3(surah.s_id)}`)
    );

    const orderCell = cell("g-order");
    const revelSpan = AppUtils.el("span", "surah-revel", surah.type === "مدنية" ? "🕌" : "🕋");
    const orderSpan = AppUtils.el("span", "note-small", `التنزيل: ${surah.order}`);
    orderCell.append(revelSpan, orderSpan);

    // Col 4 — signet
    const bookmarkCell = cell("g-bookmark");
    if (bookmarkedSurahIds?.has(surah.s_id)) bookmarkCell.textContent = "🔖";
    // Col 4 ligne 2 — marque de khatma (sous le signet)
    const khatmaCell = cell("g-khatma");
    if (khatmaSurahId === surah.s_id) khatmaCell.textContent = "🏴";

    grid.append(
      pinBtn,               // Col 1
      badge,                // Col 2
      infoCell,             // Col 2  Ligne 2
      nameCell,             // Col 3 - Ligne 1
      orderCell,            // Col 3 - Ligne 2
      bookmarkCell,         // Col 4
      khatmaCell,           // Col 4 Ligne 2
      cell("g-juz", juzStarts.length ? `<span class="juz-badge">${juzStarts.map((j) => `ج${j}`).join(" ")}</span>` : ""), // Col 6
      cell("g-sajda", calc.hasSajdaInSurah(surah.s_id) ? '<span class="item-sajda-icon">۩</span>' : ""), // Col 6
      cell("g-page", `<span class="page-tag">${APP_TEXTS.pageShort} ${surah.page_start}</span>`), // Col 7
      cell("g-verses", `<span class="surah-verses">(${surah.verses}) آية</span>`) // Col 7
    );
    container.appendChild(grid);

    container.addEventListener("click", (e) => {
      if (e.target.closest(".pin-btn") || e.target.closest(".info-btn")) return;
      window.quranApp?.goToPage(surah.page_start);
      this.closeOverlay("surahs");
    });

    pinBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!window.quranApp) return;
      window.quranApp.togglePinSurah(surah.s_id);
      this.renderSurahsList(true, surah.s_id);
    });

    infoBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.showSurahInfo(surah.s_id);
    });

    return container;
  }

  renderSurahsList(scrollToCurrent = true, preserveSurahId = null) {
    const overlay = this.overlays.surahs;
    const calc = window.quranCalculator;
    if (!overlay?.content || !calc) return;
    const container = overlay.content;

    const inAllSection = (id) =>
      container.querySelector(`.surah-section-all .item-surah[data-surah-id="${id}"]`);

    let initialClickOffset = 0;
    if (preserveSurahId) {
      const clickedEl =
        inAllSection(preserveSurahId) ||
        container.querySelector(`.item-surah[data-surah-id="${preserveSurahId}"]`);
      if (clickedEl) initialClickOffset = clickedEl.offsetTop - container.scrollTop;
    }

    const surahs = calc.getAllSurahs();
    const pinnedIds = window.quranApp?.getPinnedSurahs() || [];
    const bookmarkedSurahIds = new Set(
      (window.quranApp?.getBookmarks() || [])
        .filter((b) => b.type !== "khatma")
        .map((b) => b.surahId)
        .filter(Boolean),
    );
    const khatmaSurahId = window.quranApp?.getKhatmaBookmark()?.surahId ?? null;
    const section = (cls, title, list) => {
      const el = AppUtils.el("div", `surah-section ${cls}`);
      el.innerHTML = `<h3 class="section-title">${title}</h3>`;
      list.forEach((s) =>
        el.appendChild(this._createSurahItem(s, pinnedIds.includes(s.s_id), bookmarkedSurahIds, khatmaSurahId)),
      );
      return el;
    };

    container.replaceChildren();
    const pinned = surahs.filter((s) => pinnedIds.includes(s.s_id));
    if (pinned.length > 0) container.appendChild(section("surah-section-pinned", "🌟 السور المفضلة", pinned));
    container.appendChild(section("surah-section-all", "📑 جميع السور", surahs));

    const currentId = calc.getFirstSurahForPage(this.getCurrentPage())?.s_id;
    if (currentId) inAllSection(currentId)?.classList.add("current-item");

    if (preserveSurahId) {
      const newEl = inAllSection(preserveSurahId);
      if (newEl) {
        requestAnimationFrame(() => {
          container.scrollTop = newEl.offsetTop - initialClickOffset;
        });
      }
    } else if (scrollToCurrent && currentId) {
      const el = inAllSection(currentId);
      if (el) requestAnimationFrame(() => el.scrollIntoView({ block: "center", behavior: "auto" }));
    }
    this.filterSurahs(document.getElementById("surahSearchInput")?.value);
  }

  // ---------- 6. Fiche d'information d'une sourate ----------

  async showSurahInfo(surahId) {
    this.closeMenu();
    const overlay = this.lazyLoadOverlay("surahInfo");
    if (!overlay?.element) return;
    overlay.content.innerHTML = `
      <div class="loading-placeholder surah-info-loading">
        <div class="spinner"></div>
        <p>جاري تحميل المعلومات...</p>
      </div>
    `;
    this.showOverlay("surahInfo");

    if (!this.surahsInfo) {
      try {
        this.surahsInfo = await AppUtils.fetchJSON("./data/surainfo.json");
      } catch {
        overlay.content.innerHTML = `<div class="empty-message">⚠️ تعذر تحميل المعلومات</div>`;
        return;
      }
    }

    if (!this._surahInfoSwipeInitialized) {
      this._initSurahInfoSwipe();
    }

    this._setupSurahInfoKeyboard();
    this._updateSurahInfoUI(surahId);
  }

  _setupSurahInfoKeyboard() {
    if (this._surahInfoKeyHandler) return;
    this._surahInfoKeyHandler = (e) => {
      const overlayElem = this.overlays.surahInfo?.element;
      if (!overlayElem || !overlayElem.classList.contains("show")) return;
      if (!this.currentSurahInfoId) return;

      switch (e.key) {
        case "ArrowLeft":
          e.preventDefault();
          if (this.currentSurahInfoId < APP_CFG.TOTAL_SURAHS) this._updateSurahInfoUI(this.currentSurahInfoId + 1);
          break;
        case "ArrowRight":
          e.preventDefault();
          if (this.currentSurahInfoId > 1) this._updateSurahInfoUI(this.currentSurahInfoId - 1);
          break;
      }
    };
    document.addEventListener("keydown", this._surahInfoKeyHandler);
  }

  _removeSurahInfoKeyboard() {
    if (this._surahInfoKeyHandler) {
      document.removeEventListener("keydown", this._surahInfoKeyHandler);
      this._surahInfoKeyHandler = null;
    }
  }

  _updateSurahInfoUI(surahId) {
    const overlay = this.overlays.surahInfo;
    if (!overlay?.content) return;

    const info = this.surahsInfo.find(item => item.s === surahId);
    if (!info) {
      overlay.content.innerHTML = `<div class="empty-message">ℹ️ لا توجد معلومات متوفرة لهذه السورة</div>`;
      return;
    }

    const formattedHtml = this.formatSurahInfo(info.t);
    overlay.content.innerHTML = `<div class="surah-info-content">${formattedHtml}</div>`;
    this.currentSurahInfoId = surahId;
  }

  _initSurahInfoSwipe() {
    const element = this.overlays.surahInfo?.element;
    if (!element) return;
    this._surahInfoSwipeInitialized = true;
    AppUtils.onSwipe(element, {
      onSwipeLeft: () => {
        if (this.currentSurahInfoId < APP_CFG.TOTAL_SURAHS) this._updateSurahInfoUI(this.currentSurahInfoId + 1);
      },
      onSwipeRight: () => {
        if (this.currentSurahInfoId > 1) this._updateSurahInfoUI(this.currentSurahInfoId - 1);
      },
    });
  }

  formatSurahInfo(text) {
    const lines = text.split(/\r?\n/);
    const title = lines[0]?.trim() || "";
    const remaining = lines.slice(1);

    let html = '';
    if (title) {
      html += `<div class="surah-info-center">
               <div class="surah-info-title">${AppUtils.esc(title)}</div>
             </div>`;
    }
    let sectionIndex = 0;
    for (let line of remaining) {
      line = line.trim();
      if (line === '') {
        html += '<br>';
        continue;
      }
      const match = line.match(/^([1-9][-–:])\s*(.*)/);
      if (match) {
        const prefix = match[1];
        const rest = match[2];
        const colorClass = `sec-${sectionIndex++ % 8}`;
        html += `<div class="surah-section-title ${colorClass}">${prefix} ${AppUtils.esc(rest)}</div>`;
      } else {
        html += `<div class="surah-section-text">${AppUtils.esc(line)}</div>`;
      }
    }
    return html;
  }

  // ---------- 7. Overlay des juz et hizbs ----------

  showJuzHizb() {
    this._openMenuOverlay("juzHizb", () => this.renderJuzHizbList());
  }

  renderJuzHizbList() {
    const overlay = this.overlays.juzHizb;
    const calc = window.quranCalculator;
    if (!overlay?.content || !calc) return;
    const R = ListItemRenderer;

    const bookmarks = (window.quranApp?.getBookmarks() || []).filter((b) => b.type !== "khatma");
    const khatmaPage = window.quranApp?.getKhatmaBookmark()?.page ?? null;
    const items = calc.getHizbWithPageRange().map((hizb) => {
      const hizbNum = parseInt(hizb.hizb, 10);
      const isNewJuz = hizbNum % 2 !== 0;
      const hasBookmarkInRange = bookmarks.some((b) => b.page >= hizb.page_start && b.page <= hizb.page_end);
      const ayaText = (hizb.aya_txt || "").replace(/\s*\(\d+\)\s*$/, "").trim();
      const container = R.createContainer("juzhizb", hizb.hizb);

      // Ligne 1 : badge du juz (masqué sur les hizbs pairs), titre, signet, page
      const badge = R.createBadge(isNewJuz ? `ج${Math.ceil(hizbNum / 2)}` : "ج0");
      if (!isNewJuz) badge.style.visibility = "hidden";
      const leftElements = [];
      const hasKhatmaInRange = khatmaPage !== null && khatmaPage >= hizb.page_start && khatmaPage <= hizb.page_end;
      if (hasKhatmaInRange) leftElements.push(R.createIcon("🏴"));
      if (hasBookmarkInRange) leftElements.push(R.createIcon("🔖"));
      leftElements.push(R.createPageTag(hizb.page_start));
      container.appendChild(
        R.buildLine1({ rightElements: [badge, R.createTitle(`الحزب ${hizb.hizb}`)], leftElements }),
      );

      // Ligne 2 : texte du verset ; ligne 3 : sourate et numéro du verset
      const line2 = AppUtils.el("div", "item-line-2 juz-line2");
      line2.innerHTML = `<span class="aya-text">${AppUtils.esc(ayaText)}</span>`;
      const line3 = AppUtils.el("div", "item-line-3 juz-line3");
      line3.innerHTML = `<span class="note-small">${AppUtils.esc(hizb.s_id)}. ${AppUtils.esc(hizb.sura)} - آية (${AppUtils.esc(hizb.aya)})</span>`;
      container.append(line2, line3);

      container.addEventListener("click", () => {
        window.quranApp?.goToPage(hizb.page_start);
        this.closeOverlay("juzHizb");
      });
      return container;
    });
    overlay.content.replaceChildren(...items);

    const currentHizb = calc.getHizbForPage(this.getCurrentPage());
    if (currentHizb?.hizb) {
      setTimeout(() => {
        const el = overlay.content.querySelector(`.item-container[data-juzhizb-id="${currentHizb.hizb}"]`);
        if (el) {
          el.classList.add("current-item");
          el.scrollIntoView({ block: "center", behavior: "auto" });
        }
      }, 50);
    }
  }

  // ---------- 8. Overlay des signets, dialogues, export et import ----------

  _showBackdropDialog(html, bindButtons) {
    return new Promise((resolve) => {
      const backdrop = AppUtils.el("div", "confirm-backdrop");
      const dialog = AppUtils.el("div", "confirm-dialog");
      dialog.innerHTML = html;
      backdrop.appendChild(dialog);
      document.body.appendChild(backdrop);
      AppUtils.emit(APP_EVENTS.overlayOpened);

      const cleanup = (result) => {
        backdrop.remove();
        if (this._closeDialog === close) this._closeDialog = null;
        AppUtils.emit(APP_EVENTS.overlayClosed);
        resolve(result);
      };
      const close = () => cleanup(null);
      this._closeDialog = close;

      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) cleanup(null);
      });
      bindButtons(dialog, cleanup);
    });
  }

  // Retour / Échap : ferme la boîte de dialogue ouverte. Retourne true s'il y en avait une.
  closeDialog() {
    if (!this._closeDialog) return false;
    this._closeDialog();
    return true;
  }

  showConfirm(message) {
    return this._showBackdropDialog(
      `<p>${message}</p><div class="confirm-buttons"><button class="confirm-btn ok">نعم</button><button class="confirm-btn cancel">لا</button></div>`,
      (dialog, cleanup) => {
        dialog.querySelector(".ok").addEventListener("click", () => cleanup(true));
        dialog.querySelector(".cancel").addEventListener("click", () => cleanup(false));
      }
    );
  }

  showBookmarks() {
    this._openMenuOverlay("bookmarks", () => this.refreshBookmarksDisplay());
  }

  refreshBookmarksDisplay() {
    const overlay = this.overlays.bookmarks;
    if (!overlay?.content) return;

    this.editingBookmarkId = null;
    const bookmarks = window.quranApp?.getBookmarks() || [];
    const currentPage = this.getCurrentPage();

    const list = AppUtils.el("div", "bookmarks-list");
    if (bookmarks.length === 0) {
      list.appendChild(AppUtils.el("div", "empty-message", "لا توجد علامات مرجعية"));
    } else {
      bookmarks.forEach((bookmark) => list.appendChild(this.createBookmarkElement(bookmark)));
    }

    const input = AppUtils.el("input", "search-input");
    input.type = "text";
    input.placeholder = "اسم العلامة";
    input.value = this.getDefaultBookmarkName(currentPage);

    const addBtn = AppUtils.el("button", "confirm-btn ok", "إضافة 🔖");
    const cancelBtn = AppUtils.el("button", "confirm-btn cancel", "لا");
    cancelBtn.style.display = "none";

    const buttons = AppUtils.el("div", "bookmarks-button-container");
    buttons.append(addBtn, cancelBtn);
    const form = AppUtils.el("div", "bookmarks-add-form");
    form.append(buttons, input);

    this.bookmarkFormInput = input;
    this.bookmarkFormButton = addBtn;
    this.bookmarkFormCancel = cancelBtn

    const container = AppUtils.el("div", "bookmarks-overlay-content");
    container.append(list, form);
    if (!window.quranApp?.getKhatmaBookmark()) {
      const khatmaBtn = AppUtils.el("button", "confirm-btn ok khatma-btn", "ضع علامة الختمة 🏴");
      khatmaBtn.addEventListener("click", () => this._setKhatmaHere(currentPage));
      container.append(khatmaBtn);
    }
    overlay.content.replaceChildren(container);
    this.setupBookmarkFormHandlers(currentPage);
  }

  setupBookmarkFormHandlers(currentPage) {
    if (!this.bookmarkFormInput || !this.bookmarkFormButton) return;

    this.bookmarkFormButton.addEventListener("click", async () => {
      // ═══ MODE ÉDITION ═══
      if (this.editingBookmarkId) {
        const newName = this.bookmarkFormInput.value.trim();
        if (newName && window.quranApp?.updateBookmark(this.editingBookmarkId, newName)) {
          window.quranApp.showToast("✏️ تم تعديل الاسم");
          this.resetBookmarkForm();
          this.refreshBookmarksDisplay();
        }
        return;
      }

      // ═══ MODE AJOUT ═══
      const name = this.bookmarkFormInput.value.trim() || `صفحة ${currentPage}`;

      const existing = (window.quranApp?.getBookmarks() || []).find(
        (b) => b.type !== "khatma" && Number(b.page) === Number(currentPage),
      );

      if (existing) {
        const confirmed = await this.showConfirm(
          "هذه الآية موجودة بالفعل في المفضلة.<br>  هل تريد إضافتها على أي حال؟",
        );
        if (!confirmed) return;
      }

      window.quranApp.addBookmark({
        page: currentPage,
        name,
        date: new Date().toISOString(),
        id: `bookmark_${currentPage}_${Date.now()}`,
      });
      window.quranApp.showToast("✅ تمت إضافة العلامة");
      this.bookmarkFormInput.value = this.getDefaultBookmarkName(currentPage);
      this.refreshBookmarksDisplay();
    });

    this.bookmarkFormCancel.addEventListener("click", () => {
      this.resetBookmarkForm();
      this.refreshBookmarksDisplay();
    });
  }

  async _setKhatmaHere(page) {
    const app = window.quranApp;
    const old = app.getKhatmaBookmark();
    if (!old) {
      app.setKhatmaMarker(page, window.statsManager?.defaultKhatmaName?.());
      app.showToast(`🏴 علامة الختمة في صفحة ${page}`);
      this.refreshBookmarksDisplay();
      return;
    }
    if (old.page === page) {
      app.showToast("⚠️ علامة الختمة موجودة بالفعل على هذه الصفحة");
      return;
    }
    await this._confirmAndRefresh(
      `هل تريد نقل علامة الختمة من صفحة ${old.page} إلى صفحة ${page} ؟`,
      () => app.setKhatmaMarker(page),
      `🏴 تم نقل علامة الختمة إلى صفحة ${page}`,
    );
  }

  startEditingBookmark(bookmark) {
    if (this.editingBookmarkId) this.resetBookmarkForm();
    this.editingBookmarkId = bookmark.id;
    this.bookmarkFormInput.value = bookmark.name;
    this.bookmarkFormButton.textContent = "حفظ";
    this.bookmarkFormCancel.style.display = "inline-flex";
    document.querySelectorAll(".item-bookmark").forEach((item) => {
      item.classList.toggle(
        "editing-bookmark",
        item.dataset.bookmarkId === bookmark.id
      );
    });
  }

  resetBookmarkForm() {
    this.editingBookmarkId = null;
    this.bookmarkFormInput.value = this.getDefaultBookmarkName(this.getCurrentPage());
    this.bookmarkFormCancel.style.display = "none";
    this.bookmarkFormButton.textContent = "إضافة";
    document.querySelectorAll(".item-bookmark").forEach((item) =>
      item.classList.remove("editing-bookmark")
    );
  }

  createBookmarkElement(bookmark) {
    const item = ListItemRenderer.createContainer("bookmark", bookmark.id);
    this.renderBookmarkDisplayMode(item, bookmark);
    return item;
  }

  _formatDate(iso) {
    const date = iso ? new Date(iso) : null;
    if (!date || isNaN(date)) return "";
    const yy = String(date.getFullYear()).slice(-2);
    const mm = AppUtils.pad2(date.getMonth() + 1);
    const dd = AppUtils.pad2(date.getDate());
    return `${yy}-${mm}-${dd}`;
  }

  _formatTime(iso) {
    const date = iso ? new Date(iso) : null;
    if (!date || isNaN(date)) return "";
    const hh = AppUtils.pad2(date.getHours());
    const mn = AppUtils.pad2(date.getMinutes());
    return `${hh}:${mn}`;
  }

  renderBookmarkDisplayMode(item, bookmark) {
    const R = ListItemRenderer;
    const isKhatma = bookmark.type === "khatma";
    item.classList.add("bookmark-card");
    if (isKhatma) item.classList.add("bookmark-khatma");

    const nameSpan = AppUtils.el(
      "span",
      "item-title bookmark-name",
      isKhatma ? `${bookmark.name} 🏴` : bookmark.name,
    );
    nameSpan.dataset.id = bookmark.id;

    const currentPage = Number(this.getCurrentPage());
    const bookmarkPage = Number(bookmark.page);
    const isSamePage = bookmarkPage === currentPage;

    // ─── La grille 4 colonnes ───
    const grid = AppUtils.el("div", "bookmark-grid-3col");

    // Col 0 : icône ✏️
    const editCol = AppUtils.el("div", "item-edit-col");
    editCol.appendChild(
      this._makeBookmarkIconBtn("icon-btn--edit", "تعديل الاسم", "✏️", bookmark.id),
    );

    // Col 1 : nom + date
    const rightCol = AppUtils.el("div", "item-right-col");
    const nameRow = AppUtils.el("div", "item-title-row");
    nameRow.appendChild(nameSpan);   // ← plus d'icône ✏️ ici
    const dateRow = AppUtils.el("div", "item-date-row");
    dateRow.appendChild(
      AppUtils.el("span", "note-small", this._formatDate(bookmark.lastModified) || "غير معروف"),
    );
    rightCol.append(nameRow, dateRow);

    // Col 2 : page + heure
    const centerCol = AppUtils.el("div", "item-center-col");
    centerCol.appendChild(R.createPageTag(bookmark.page));
    centerCol.appendChild(
      AppUtils.el("span", "note-small bookmark-time", this._formatTime(bookmark.lastModified)),
    );

    // Col 3 : actions ♻️ 🗑️
    const leftCol = AppUtils.el("div", "item-left-col");
    if (!isSamePage) {
      leftCol.appendChild(
        this._makeBookmarkIconBtn("icon-btn--replace", "استبدال الصفحة", "♻️", bookmark.id),
      );
    }
    leftCol.appendChild(
      this._makeBookmarkIconBtn("icon-btn--remove", "حذف", "🗑️", bookmark.id),
    );

    // Assemblage : 4 colonnes
    grid.append(editCol, rightCol, centerCol, leftCol);
    item.appendChild(grid);

    this.attachBookmarkEvents(item, bookmark);
  }

  attachBookmarkEvents(item, bookmark) {
    item.querySelector(".icon-btn--edit")?.addEventListener("click", (e) => {
      e.stopPropagation();
      this.startEditingBookmark(bookmark);
    });

    item.querySelector(".icon-btn--replace")?.addEventListener("click", async (e) => {
      e.stopPropagation();
      const currentPage = Number(window.quranReader?.getCurrentPage?.() ?? this.getCurrentPage());
      const oldPage = Number(bookmark.page);

      if (oldPage === currentPage) {
        window.quranApp?.showToast("⚠️ العلامة موجودة بالفعل على هذه الصفحة");
        return;
      }


      await this._confirmAndRefresh(
        `هل تريد نقل العلامة (${AppUtils.esc(bookmark.name)}) من صفحة ${oldPage} إلى صفحة ${currentPage} ؟`,
        () => window.quranApp?.replaceBookmarkPage(bookmark.id, currentPage),
        `♻️ تم نقل العلامة من صفحة ${oldPage} إلى ${currentPage}`,
      );
    });

    item.querySelector(".icon-btn--remove")?.addEventListener("click", async (e) => {
      e.stopPropagation();
      await this._confirmAndRefresh(
        `هل تريد حذف ${bookmark.type === "khatma" ? "🏴 علامة الختمة" : "العلامة"} (${AppUtils.esc(bookmark.name)}) ؟`,
        () => window.quranApp?.removeBookmarkById(bookmark.id),
        "✖️ تمت إزالة العلامة",
      );
    });

    item.addEventListener("click", () => {
      window.quranApp?.goToPage(bookmark.page);
      this.closeOverlay("bookmarks");
    });
  }

  showImportChoice() {
    return this._showBackdropDialog(
      `<p>كيف تريد استيراد البيانات؟</p><div class="confirm-buttons"><button class="confirm-btn ok" id="mergeBtn">دمج</button><button class="confirm-btn" id="replaceBtn">استبدال</button><button class="confirm-btn cancel" id="cancelBtn">إلغاء</button></div>`,
      (dialog, cleanup) => {
        dialog.querySelector("#mergeBtn").addEventListener("click", () => cleanup("merge"));
        dialog.querySelector("#replaceBtn").addEventListener("click", () => cleanup("replace"));
        dialog.querySelector("#cancelBtn").addEventListener("click", () => cleanup(null));
      }
    );
  }

  _toBase64(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    return btoa(binary);
  }

  _hasPinnedReciters() {
    return Object.keys(window.RIWAYAT_CONFIG || {}).some((riwaya) => {
      const list = window.quranApp.getPreferenceJSON(`pinnedReciters_${riwaya}`, []);
      return Array.isArray(list) && list.length > 0;
    });
  }

  async exportBookmarks() {
    const app = window.quranApp;
    const st = window.statsManager?.data;
    const hasStats = Object.keys(st?.pages || {}).length > 0 || (st?.khatma?.count || 0) > 0;
    if (!app.bookmarks?.length && !app.pinnedSurahs?.length && !this._hasPinnedReciters() && !hasStats) {
      app.showToast("⚠️ لا توجد بيانات للتصدير");
      return;
    }

    const fileName = `${window.APP_ID}_backup_${new Date().toISOString().slice(2, 10)}`;
    const dataUrl = "data:application/json;base64," + this._toBase64(app.exportUserData());

    if (hasNativeShare()) {
      window.plugins.socialsharing.shareWithOptions(
        {
          message: "نسخة احتياطية: العلامات المرجعية، السور المفضلة والإحصائيات", subject: fileName,
          files: [dataUrl],
          chooserTitle: "حفظ أو مشاركة الملف",
        },
        () => app.showToast("✅ تم التصدير"),
        (err) => app.showToast("❌ " + err),
      );
      return;
    }

    const a = AppUtils.el("a");
    a.href = dataUrl;
    a.download = fileName + ".json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    app.showToast("✅ تم التصدير");
  }

  importBookmarks() {
    const input = AppUtils.el("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.style.display = "none";
    document.body.appendChild(input);
    input.addEventListener("cancel", () => input.remove());

    input.addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) {
        input.remove(); return;
      }
      if (file.size > 2 * 1024 * 1024) {
        window.quranApp?.showToast("❌ الملف كبير جدًا");
        input.remove(); return;
      }
      const reader = new FileReader();
      reader.onload = async (ev) => {
        try {
          const json = ev.target.result;
          const choice = await this.showImportChoice();
          if (!choice) {
            input.remove(); return;
          }

          const success = window.quranApp.importUserData(json, choice === "merge");
          if (success) {
            window.quranApp?.showToast("✅ تم استيراد البيانات");
            this.refreshBookmarksDisplay();
            if (this.overlays.surahs?.element?.classList.contains("show")) {
              this.renderSurahsList();
            }
          } else {
            window.quranApp?.showToast("❌ فشل الاستيراد: الملف غير صالح");
          }
        } catch {
          window.quranApp?.showToast("❌ خطأ في قراءة الملف");
        } finally {
          input.remove();
        }
      };
      reader.readAsText(file);
    });

    input.click();
  }

  // ----------  Overlay « aller à » (verset ou page) ----------

  showPageInputDialog() {
    this.closeMenu();
    const A = window.AyaPicker;
    if (!A) return;

    const pos = A.currentPos();
    const overlay = this.lazyLoadOverlay("goTo");
    if (!overlay?.content) return;

    const body = overlay.content;
    body.innerHTML = /*html*/ `
  <div class="aya-label">الانتقال إلى آية</div>
  <div class="goto-row">
    <div class="aya-pair">
      <button type="button" class="custom-select-btn" id="goS"><span class="custom-select-val"></span><span class="custom-select-arrow">▾</span></button>
      <input type="tel" id="goAyaField" class="search-input" inputmode="numeric" pattern="[0-9]*">
    </div>
    <button type="button" class="confirm-btn ok aya-go" id="goAyaBtn">اذهب</button>
  </div>
  <div class="aya-label">الانتقال إلى صفحة (1-604)</div>
  <div class="page-input-row">
    <input type="tel" id="goPageField" class="search-input"
           inputmode="numeric" pattern="[0-9]*" placeholder="1-604">
    <button type="button" class="confirm-btn ok" id="goPageBtn">اذهب</button>
  </div>`;

    const field = body.querySelector("#goPageField");
    const goAyaBtn = body.querySelector("#goAyaBtn");
    const goPageBtn = body.querySelector("#goPageBtn");

    const safePage = (n) => {
      const p = parseInt(n, 10);
      return AppUtils.isValidPage(p) ? p : 1;
    };

    const pageOf = () => {
      const p = window.quranAudioPlayer?._getPageForAya?.(pos.s, pos.a);
      return AppUtils.isValidPage(p) ? p : null;
    };

    field.value = String(pageOf() || safePage(window.quranApp?.getCurrentPage?.()));

    const selectAll = () => {
      try { field.setSelectionRange(0, field.value.length); }
      catch { field.select?.(); }
    };
    field.addEventListener("focus", selectAll);
    field.addEventListener("click", () => {
      if (document.activeElement === field &&
        field.selectionStart === field.selectionEnd) selectAll();
    });

    const ayaField = body.querySelector("#goAyaField");
    const sBtn = body.querySelector("#goS");
    const toLatin = (s) => String(s).replace(/[٠-٩]/g, (d) => d.charCodeAt(0) - 1632);
    const maxAya = () => A.totalOf(pos.s) || 1;

    const syncPage = () => {
      const pg = pageOf();
      if (pg) {
        field.value = String(pg);
        if (document.activeElement === field) selectAll();
      }
    };

    const refresh = () => {
      const s = A.surahs().find((x) => Number(x.s_id) === Number(pos.s));
      sBtn.querySelector(".custom-select-val").textContent = `${pos.s}. ${s?.name || ""}`;
      ayaField.placeholder = `1-${maxAya()}`;
      ayaField.value = String(pos.a);
    };
    refresh();

    sBtn.addEventListener("click", () =>
      window.Picker.open(
        APP_TEXTS.pickSurah,
        A.surahs().map((s) => ({ value: s.s_id, label: `${s.s_id}. ${s.name}` })),
        pos.s,
        (v) => { pos.s = +v; pos.a = 1; refresh(); syncPage(); },
      ),
    );

    ayaField.addEventListener("focus", () => ayaField.select?.());
    ayaField.addEventListener("input", () => {
      const v = parseInt(toLatin(ayaField.value), 10);
      if (Number.isInteger(v) && v >= 1 && v <= maxAya()) { pos.a = v; syncPage(); }
    });
    ayaField.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); goAyaBtn.click(); }
    });

    goAyaBtn.addEventListener("click", () => {
      const a = parseInt(toLatin(ayaField.value), 10);
      if (!Number.isInteger(a) || a < 1 || a > maxAya()) {
        window.quranApp?.showToast(`⚠️ رقم آية غير صالح (1-${maxAya()})`);
        ayaField.focus();
        return;
      }
      pos.a = a;
      const page = pageOf();
      if (!page) {
        window.quranApp?.showToast("⚠️ لم يتم العثور على الآية");
        return;
      }
      this.closeOverlay("goTo");
      setTimeout(() => {
        window.quranApp?.goToPage(page);
        window.overlayManager?.flashAya({ s: Number(pos.s), a: Number(pos.a) }, page);
      }, 150);
    });

    const goPage = () => {
      const page = parseInt(toLatin(field.value), 10);
      if (!AppUtils.isValidPage(page)) {
        window.quranApp?.showToast("⚠️ رقم صفحة غير صالح (1-604)");
        field.focus();
        selectAll();
        return;
      }
      this.closeOverlay("goTo");
      this._refreshBookLayout();
      setTimeout(() => window.quranApp?.goToPage(page), 100);
    };
    goPageBtn.addEventListener("click", goPage);
    field.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); goPage(); }
    });

    this.showOverlay("goTo");
  }

  _refreshBookLayout() {
    if (window.quranReader?.readingMode !== "book") return;
    setTimeout(() => {
      window.quranReader._adjustFooterHeight();
      const img = window.quranReader.elements.pageScroll?.querySelector(".page-wrapper.active img");
      if (img && window.quranReader._applyBookImageStyle) window.quranReader._applyBookImageStyle(img);
    }, 350);
  }

  flashAya(p, page) {
    const player = window.quranAudioPlayer;
    if (!player?.ayaCoordsLoaded || !player.isStopped) return;
    const rects = player._getAyaRects(p.s, p.a);
    if (!rects?.length) return;
    setTimeout(() => {
      const r = window.quranReader;
      if (!r || r.currentPage !== page || !player.isStopped) return;
      const img = r.readingMode === "book" ? r.elements.pageScroll?.querySelector(`.page-wrapper[data-page="${page}"] img`) : null;
      const go = () => {
        if (!player.isStopped) return;
        r.highlightAya(p.s, p.a, rects);
        setTimeout(() => {
          if (player.isStopped) r.clearHighlight();
        }, 3000);
      };
      if (img && !(img.complete && img.naturalWidth > 0)) img.addEventListener("load", go, { once: true });
      else go();
    }, 400);
  }

  // ----------  Overlay du tajweed ----------

  showTajweed() {
    this._openMenuOverlay("tajweed", () => this.prepareTajweedContent());
  }

  prepareTajweedContent() {
    const overlay = this.overlays.tajweed;
    if (overlay?.content) overlay.content.innerHTML = `<div class="tajweed-text">
      <div class="tajweed-image">
        <img src="./media/000.webp" alt="قواعد التجويد الملونة" loading="lazy">
      </div>
      <p><span class="tj-red tj-bold tj-title">أولاً – اللون الأحمر (بتدرّجاته):</span></p>
      <p>يرمز للمدود بأزمنتها المختلفة حسب تدرّج اللون.</p>
      <ul>
        <li><span class="tj-red-dark tj-bold">اللون الأحمر الغامق</span>، يرمز للمد اللازم ويمد ست حركات، ويشمل المد الكَلمي (بنوعيه المثقّل والمخفّف) والمد الحرفي (بنوعيه المثقّل والمخفّف).</li>
        <li><span class="tj-red tj-bold">اللون الأحمر القاني:</span> يرمز للمد الواجب ويُمدّ خمس حركات ويشمل المد المتّصل والمد المنفصل والصلة الكبرى.</li>
        <li><span class="tj-orange tj-bold">اللون البرتقالي:</span> يرمز للمد الجائز، ويمد حركتين أو أربع أو ست حركات في حال الوقف على رؤوس الآي كما رسمت في المصاحف، ويشمل هذا المد الجائز كلاً من المد العارض للسكون، ومد اللين.</li>
        <li><span class="tj-yellow tj-bold">اللون الكمّوني:</span> يرمز للمد الطبيعي وهو حركتان فقط سواء للألف المحذوفة من الرسم العثماني أو للصلة الصغرى.</li>
      </ul>
      <p><strong><span class="tj-green tj-title">ثانياً – اللون الأخضر:</span></strong></p>
      <p>يرمز لموقع الغنّة وزمنها حركتان، أما تمييزها (مرقّقة أو مفخّمة والنطق بها بشكل عام، فهذا لا بدّ من الرجوع به إلى التلقّي والمشافهة)، وقد تكون لغنّة الإخفاء، أو الإخفاء الشفوي، أو للنون المشدّدة أو الميم المشدّدة، وهي تشكّل مع اللون الرمادي حكم الإدغام بغنّة وحكم الإقلاب.</p>
      <p><strong><span class="tj-blue tj-title">ثالثاً – اللون الأزرق:</span></strong></p>
      <ul>
        <li><span class="tj-navy tj-bold">الأزرق الغامق:</span> لوّنت به الراء المفخّمة فقط دون التعرّض لحروف الاستعلاء ذات المراتب المختلفة للتفخيم دفعاً للتشويش عن القارئ.</li>
        <li><span class="tj-sky tj-bold">الأزرق السماوي:</span> بالنسبة لحروف القلقلة الصغرى فقد لوّنت مع إشارة السكون التي عليها، أما بالنسبة للقلقلة الكبرى فقد لونت عند الوقف عليها في رؤوس الآي (دون تلوين الحركة).</li>
      </ul>
      <p><span class="tj-gray tj-bold tj-title">رابعاً - اللون الرمادي:</span></p>
      <p>لما يُكتب ولا يُلفظ من الحروف، كحالة اللام الشمسية لتمييزها عن اللام القمرية، وألف التفريق، والمرسوم خلاف اللفظ، وهمزة الوصل داخل الكلمة، وكرسي الألف المحذوفة (الخنجرية)، والإدغام المتجانس، والإدغام المتقارب، وكذلك النون والتنوين الخاضعتان لحكم الإقلاب (بمساعدة اللون الأخضر لحرف الميم الصغيرة الموجودة فوق حرف النون أو في مكان التنوين)، وكذلك النون والتنوين الخاضعتان لحكم الإدغام بغُنّة (بمساعدة اللون الأخضر للحرف المدغم فيه ـ لأنّ الغنّة عليه).</p>
    </div>`;
  }

  // ----------  Overlay du khatm ----------

  showKhatm() {
    this._openMenuOverlay("khatm", () => this.prepareKhatmContent());
  }

  prepareKhatmContent() {
    const overlay = this.overlays.khatm;
    if (!overlay?.content || overlay.content.children.length > 0) return;
    overlay.content.innerHTML = `<div class="khatm-page">
      <img src="./media/605.webp" alt="دعاء ختم القرآن - الصفحة 605" loading="lazy">
      <img src="./media/606.webp" alt="دعاء ختم القرآن - الصفحة 606" loading="lazy">
    </div>`;
  }

  // ---------- 11. À propos, partage et sauvegarde ----------

  showAbout() {
    this._openMenuOverlay("about", () => this.renderAboutContent());
  }

  renderAboutContent() {
    const overlay = this.overlays.about;
    if (!overlay?.content) return;
    const version = encodeURIComponent(window.APP_VERSION || "?");
    const appName = window.APP_NAME;

    overlay.content.innerHTML = `
  <div class="about-content">
    <p class="about-title">
      <strong>${appName}</strong>
      <span class="about-version">v${version}</span>
    </p>
    <p class="about-desc">
      تطبيق شامل لقراءة القرآن الكريم. مطابق للمصحف الورقي المعتمد:
      <strong>مصحف التجويد الملون برواية حفص عن الإمام عاصم الكوفي</strong> من طريق الشاطبية.
    </p>
    <div class="contact-grid-container">
      <a href="https://quran-58c7cd.gitlab.io/" target="_blank" rel="noopener" class="contact-box-item">
        <span>🌐 زيارة الموقع</span>
      </a>
      <a href="mailto:zdig1.0@gmail.com?subject=quran%20${window.APP_ID}&body=App%20Version:%20${version}%0A---%0A%0A" class="contact-box-item">
        <span>📧 تواصل معنا</span>
      </a>
    </div>
    <div class="about-stats">
      <div class="about-stat"><span>السور</span><strong>114</strong></div>
      <div class="about-stat"><span>الآيات</span><strong>6236</strong></div>
      <div class="about-stat"><span>الصفحات</span><strong>604</strong></div>
      <div class="about-stat"><span>الأجزاء</span><strong>30</strong></div>
      <div class="about-stat"><span>الأحزاب</span><strong>60</strong></div>
      <div class="about-stat"><span>السجدات</span><strong>15</strong></div>
    </div>

    <p class="about-credits-line">
      <span>صفحات المصحف:</span>
      <a href="https://easyquran.com/" target="_blank" rel="noopener">دار المعرفة</a>
      · <span>النص والتفسير:</span>
      <a href="https://quran.ksu.edu.sa/" target="_blank" rel="noopener">Quran.ksu.edu.sa</a>
      · <span>التلاوات:</span>
      <a href="https://everyayah.com" target="_blank" rel="noopener">EveryAyah.com</a>
    </p>

    <p class="about-footer">
      جميع الحقوق محفوظة © 2026<br>
      GDZ 🍉
    </p>
  </div>`;
  }

  showBackupDialog() {
    this.closeMenu();
    const overlay = this.lazyLoadOverlay("backup");
    if (!overlay?.element) return;
    this.showOverlay("backup");

    if (this._backupBound) return;
    this._backupBound = true;
    document.getElementById("backupExportBtn").addEventListener("click", () => {
      this.closeOverlay("backup");
      this.exportBookmarks();
    });
    document.getElementById("backupImportBtn").addEventListener("click", () => {
      this.closeOverlay("backup");
      this.importBookmarks();
    });
  }

  shareApp() {
    const appName = window.APP_NAME;
    const appUrl = "https://quran-58c7cd.gitlab.io/";
    const shortMessage = `📗 ${appName}\n تطبيق متكامل لقراءة القرآن الكريم والاستماع إليه ودراسته.      \n يضم التفسير الميسّر، والبحث المتقدم، بالإضافة إلى قواعد التجويد.\n`;

    if (hasNativeShare()) {
      window.plugins.socialsharing.shareWithOptions(
        {
          message: shortMessage,
          subject: appName,
          url: appUrl,
          chooserTitle: "مشاركة التطبيق",
        },
        () => window.quranApp?.showToast("✅ تم فتح المشاركة"),
        () => window.quranApp?.showToast("❌ تعذر فتح المشاركة")
      );
    } else if (navigator.share) {
      navigator.share({
        title: appName,
        text: shortMessage,
        url: appUrl,
      })
        .then(() => window.quranApp?.showToast("✅ تمت المشاركة"))
        .catch((err) => {
          if (err.name !== "AbortError") {
            window.quranApp?.showToast("❌ تعذرت المشاركة");
          }
        });
    } else {
      (navigator.clipboard?.writeText(appUrl) ?? Promise.reject())
        .then(() => {
          window.quranApp?.showToast("📋 تم نسخ رابط التطبيق");
        })
        .catch(() => {
          prompt("انسخ رابط التطبيق:", appUrl);
        });
    }
  }

  // ---------- 13. Gestion générale des overlays ----------

  showOverlay(name) {
    const overlay = this.overlays[name];
    if (!overlay?.element) return;
    const stack = (this._parents[name] || []).includes(this.currentOverlay);
    if (!stack) [...this._stack].reverse().forEach((n) => n !== name && this.closeOverlay(n));
    this._stack = this._stack.filter((n) => n !== name);
    this._stack.push(name);
    overlay.element.style.zIndex = String(9999 + this._stack.length);
    overlay.element.classList.add("show");
    document.body.style.overflow = "hidden";
    this.currentOverlay = name;
    AppUtils.emit(APP_EVENTS.overlayOpened, { overlay: name });
  }

  closeOverlay(name) {
    const overlay = this.overlays[name];
    if (!overlay?.element) return;
    overlay.element.classList.remove("show");
    overlay.element.style.zIndex = "";
    this._stack = this._stack.filter((n) => n !== name);

    if (name === "audio" && !window.quranAudioPlayer?.isStopped) window.quranAudioPlayer?._showMiniBar();
    if (name === "surahInfo") this._removeSurahInfoKeyboard();

    if (this.currentOverlay === name) this.currentOverlay = this._stack.at(-1) ?? null;
    if (!this.currentOverlay) document.body.style.overflow = "";

    if (name === "tafsir" && this._tafsirSavedPage && window.quranReader?.goToPage) {
      setTimeout(() => {
        window.quranReader.goToPage(this._tafsirSavedPage);
        this._tafsirSavedPage = null;
      }, 50);
    }
    AppUtils.emit(APP_EVENTS.overlayClosed, { overlay: name });
  }

  closeCurrentOverlay() {
    if (this.currentOverlay) this.closeOverlay(this.currentOverlay);
  }
}

// ============================================================
//  DÉMARRAGE
// ============================================================

window.overlayManager = new OverlayManager();
if (typeof window !== "undefined") window.OverlayManager = OverlayManager;