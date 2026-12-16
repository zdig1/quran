// ============================================================
//  FICHIER : settings.js
//  Rôle : écran « الإعدادات » — regroupe les réglages et ouvre
//         les écrans qui existent déjà (aucune logique dupliquée).
//  Chargé APRÈS overlays.js.
// ============================================================

(function () {
  "use strict";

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

  window.addEventListener(APP_EVENTS.audioPrefsChanged, () => {
    const om = window.overlayManager;
    if (om?.currentOverlay === "settings") om.renderSettings();
  });
  window.addEventListener(APP_EVENTS.overlayClosed, () => window.overlayManager?.currentOverlay === "settings" && window.overlayManager.renderSettings());

  // ---------- Actions ----------

  function setTheme(value) {
    const app = window.quranApp;
    if (!app || app.theme === value) return;
    app.theme = value;
    app.applyTheme();
    app.saveToLocalStorage();
    AppUtils.emit(APP_EVENTS.themeChanged, { theme: value });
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
        section("الصوت",
          this._settingsReciterRow(),
          this._settingsSleepRow(),
          this._settingsMemRow(),
          this._settingsDownloadsRow()),
        section("البيانات",
          this._settingsStatsRow(),
          navRow("💾", "النسخ الاحتياطي", "", () => this.showBackupDialog()),),
        section("التطبيق",
          navRow("🔗", "شارك التطبيق", "", () => this.shareApp()),
          navRow("ℹ️", "حول التطبيق", "", () => this.showAbout()),),
      );
      content.scrollTop = scroll;
    },

    // ---------- Lignes ----------

    _settingsThemeRow() {
      const app = window.quranApp;
      const themes = APP_CFG.THEMES;
      const current = themes.find((t) => t.value === app?.theme) || themes[0];
      return navRow("🎨", "الوضع", current.label, () => {
        window.Picker?.open("🎨 المظهر", themes, app?.theme, (value) => {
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
      const value = sum?.verses ? `${sum.verses} آية • ${AppUtils.formatBytes(sum.bytes)}` : "";
      return navRow("📥", "التحميلات الصوتية", value, () => window.offlineAudio?.openManager());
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
  }
})();
