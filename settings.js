// ============================================================
//  FICHIER : settings.js
//  Rôle : écran « الإعدادات » — regroupe les réglages et ouvre
//         les écrans qui existent déjà (aucune logique dupliquée).
//  Chargé APRÈS overlays.js.
// ============================================================

(function () {
  "use strict";

  // ---------- Configuration ----------

  const THEMES = [
    { value: "light", label: "☀️ نهاري" },
    { value: "sepia", label: "📜 بنّي" },
    { value: "night", label: "🌙 ليلي" },
  ];

  // ---------- Helpers d'interface ----------

  const el = (tag, cls, text) => AppUtils.el(tag, cls ?? "", text ?? null);

  function rowNodes(icon, label, value) {
    const nodes = [el("span", "settings-row-icon", icon), el("span", "settings-row-label", label)];
    if (value) nodes.push(el("span", "settings-row-value", value));
    nodes.push(el("span", "settings-row-chevron", "›"));
    return nodes;
  }

  function navRow(icon, label, value, onClick) {
    const row = el("button", "settings-row");
    row.type = "button";
    row.append(...rowNodes(icon, label, value));
    row.addEventListener("click", onClick);
    return row;
  }

  function section(title, ...rows) {
    const s = el("section", "settings-section");
    s.append(el("h3", "settings-section-title", title), ...rows.filter(Boolean));
    return s;
  }

  const toast = (msg) => window.quranApp?.showToast?.(msg);
  const MB = (bytes) => `${(bytes / 1048576).toFixed(1)} MB`;

  // ---------- Retour automatique aux réglages ----------
  // Quand un écran plein format ouvert depuis les réglages est fermé,
  // on revient aux réglages (comme pour les sélecteurs).

  let returnTo = null;

  function go(overlayName, open) {
    returnTo = overlayName;
    open();
  }

  window.addEventListener(APP_EVENTS.overlayClosed, (e) => {
    if (!returnTo || e.detail?.overlay !== returnTo) return;
    returnTo = null;
    // Si un autre écran vient de s'ouvrir à la place, on ne revient pas
    setTimeout(() => {
      if (!window.overlayManager.currentOverlay) window.overlayManager.showSettings();
    }, 0);
  });

  window.addEventListener("quran:audioPrefsChanged", () => {
    const om = window.overlayManager;
    if (om?.currentOverlay === "settings") om.renderSettings();
  });

  // ---------- Actions ----------

  function setTheme(value) {
    const app = window.quranApp;
    if (!app || app.theme === value) return;
    app.theme = value;
    app.applyTheme();
    app.saveToLocalStorage();
    app.updateAllThemeIcons?.();
    AppUtils.emit("quran:themeChanged", { theme: value });
  }

  function reciterInfo() {
    const player = window.quranAudioPlayer;
    const riwaya = player?.currentRiwaya || window.ACTIVE_RIWAYA || "hafs";
    const list = window.RIWAYAT_CONFIG?.[riwaya]?.reciters || [];
    const id = player?.currentReciter?.id || window.quranApp?.getPreference(`reciter_${riwaya}`) || list[0]?.id || null;
    return { player, list, id, name: list.find((r) => r.id === id)?.name || "" };
  }

  // ============================================================
  //  EXTENSION : OverlayManager — réglages
  // ============================================================

  Object.assign(OverlayManager.prototype, {
    showSettings() {
      this._openMenuOverlay("settings", () => this.renderSettings());
    },

    renderSettings() {
      const content = this.overlays.settings?.content;
      if (!content) return;
      const scroll = content.scrollTop;

      content.replaceChildren(
        section("المظهر", this._settingsThemeRow()),
        section("الصوت", this._settingsReciterRow(), this._settingsSleepRow(), this._settingsMemRow()),
        section(
          "البيانات",
          this._settingsDownloadsRow(),
          this._settingsStatsRow(),
          navRow("💾", "تصدير نسخة احتياطية", "", () => this.exportBookmarks()),
          navRow("📂", "استيراد نسخة احتياطية", "", () => this.importBookmarks()),
        ),
        section(
          "التطبيق",
          navRow("🔗", "شارك التطبيق", "", () => this.shareApp()),
          navRow("ℹ️", "حول التطبيق", "", () => go("about", () => this.showAbout())),
        ),
        el("p", "settings-version", `${window.APP_NAME || ""} • v${window.APP_VERSION || "?"}`),
      );

      content.scrollTop = scroll;
    },

    // ---------- Lignes ----------

    _settingsThemeRow() {
      const app = window.quranApp;
      const current = THEMES.find((t) => t.value === app?.theme) || THEMES[0];
      return navRow("🎨", "الوضع", current.label, () => {
        window.Picker?.open("🎨 المظهر", THEMES, app?.theme, (value) => {
          setTheme(value);
          this.renderSettings();
        });
      });
    },

    _settingsReciterRow() {
      return navRow("🎙️", "القارئ", reciterInfo().name, () => {
        const player = window.quranAudioPlayer;
        if (!player) return toast("⚠️ المشغل غير متاح");
        player.showReciterPicker(); // même sélecteur (avec favoris) que le lecteur audio
      });
    },

    _settingsSleepRow() {
      const player = window.quranAudioPlayer;
      const active = !!(player && (player._sleepEndsAt || player._sleepSurahEnd || player._sleepPending));
      const value = active ? player.sleepLabel() : "غير مفعّل";
      return navRow("🕐", "إيقاف تلقائي", value, () => {
        if (!window.quranAudioPlayer) return toast("⚠️ المشغل غير متاح");
        window.quranAudioPlayer._showSleepPicker();
      });
    },

    _settingsMemRow() {
      const ready = typeof loadMemCfg === "function";
      const cfg = ready ? loadMemCfg() : null;
      const value = cfg ? `×${cfg.perVerse} آية • ×${cfg.passes} مقطع` : "";
      return navRow("🧠", "إعدادات التكرار", value, () => {
        const player = window.quranAudioPlayer;
        if (!player || !ready) return toast("⚠️ المشغل غير متاح");
        // enregistre à chaque choix, puis rafraîchit le résumé
        player._showMemSettings(loadMemCfg(), () => this.renderSettings());
      });
    },

    _settingsDownloadsRow() {
      const { id } = reciterInfo();
      const sum = id ? window.offlineAudio?.summary(id) : null;
      const value = sum?.verses ? `${sum.verses} آية • ${MB(sum.bytes)}` : "";
      return navRow("📥", "التحميلات الصوتية", value, () => go("offline", () => window.offlineAudio?.openManager()));
    },

    _settingsStatsRow() {
      return navRow("📊", "إعدادات الإحصائيات", "", () => window.statsManager?._showGoalEditor?.());
    },
  });

  // ---------- Branchement ----------

  const om = window.overlayManager;
  if (om) {
    om._overlayConfig.settings = {
      element: "settingsOverlay",
      closeBtn: "closeSettingsBtn",
      content: "settingsContent",
    };
    document.getElementById("settingsBtn")?.addEventListener("click", () => om.showSettings());
  }
})();
