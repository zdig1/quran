// ============================================================
//  FICHIER : offline-audio.js
//  Rôle : écoute hors ligne — stockage des versets (IndexedDB),
//         téléchargement (sourate / plage), nettoyage automatique
//         et écran de gestion des téléchargements.
//  Chargé AVANT audio.js. API globale : window.offlineAudio
// ============================================================

(function () {
  "use strict";

  // ---------- Configuration ----------

  const DB_NAME = "hafs-audio";
  const DB_VERSION = 2;
  const BASE_URL = "https://everyayah.com/data/";
  const AUTO_TTL_MS = 15 * 24 * 60 * 60 * 1000; // téléchargements auto : 15 jours sans écoute
  const TOUCH_MS = 12 * 60 * 60 * 1000; // rafraîchit la date d'usage au plus toutes les 12 h
  const PARALLEL = 3;
  const RETRIES = 3;

  const MODE_AUTO = 0;
  const MODE_MANUAL = 1;

  const pad3 = (n) => String(n).padStart(3, "0");
  const keyOf = (rec, s, a) => `${rec}/${pad3(s)}${pad3(a)}`;

  function parseKey(key) {
    const i = key.lastIndexOf("/");
    return { rec: key.slice(0, i), s: Number(key.slice(i + 1, i + 4)), a: Number(key.slice(i + 4)) };
  }

  function emit(name) {
    if (typeof window !== "undefined" && window.dispatchEvent) window.dispatchEvent(new CustomEvent(name));
  }

  // ============================================================
  //  1. STOCKAGE
  //     "ayat"   : "récitateur/002255" -> Blob (mp3)
  //     "verses" : "récitateur/002255" -> { m: 1 manuel | 0 auto, u: dernier usage, z: taille }
  // ============================================================

  class OfflineAudioStore {
    constructor() {
      this.db = null;
      this.idx = new Map(); // clé -> { m, u, z } (index en mémoire)
      this.job = null; // { ctrl, mode, rec, done, total, promise }
      this.ready = this._init();
    }

    // ---------- IndexedDB ----------

    _open() {
      if (this.db) return Promise.resolve(this.db);
      return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (ev) => {
          const db = req.result;
          const tx = req.transaction;
          if (!db.objectStoreNames.contains("ayat")) db.createObjectStore("ayat");
          const verses = db.createObjectStore("verses");
          if (ev.oldVersion === 1) {
            // Migration v1 -> v2 : les versets déjà téléchargés deviennent « manuels »
            tx.objectStore("ayat").openCursor().onsuccess = (e) => {
              const c = e.target.result;
              if (!c) return;
              verses.put({ m: MODE_MANUAL, u: Date.now(), z: c.value?.size || 0 }, c.key);
              c.continue();
            };
            if (db.objectStoreNames.contains("meta")) db.deleteObjectStore("meta");
          }
        };
        req.onsuccess = () => {
          this.db = req.result;
          resolve(this.db);
        };
        req.onerror = () => reject(req.error);
      });
    }

    async _run(stores, mode, fn) {
      const db = await this._open();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(stores, mode);
        let out;
        try {
          out = fn(tx);
        } catch (e) {
          reject(e);
          return;
        }
        tx.oncomplete = () => resolve(out ? out.result : undefined);
        tx.onerror = tx.onabort = () => reject(tx.error);
      });
    }

    async _init() {
      try {
        const [keys, vals] = await Promise.all([
          this._run(["verses"], "readonly", (tx) => tx.objectStore("verses").getAllKeys()),
          this._run(["verses"], "readonly", (tx) => tx.objectStore("verses").getAll()),
        ]);
        this.idx.clear();
        keys.forEach((k, i) => this.idx.set(k, vals[i]));
        await this.cleanup();
      } catch {
        /* IndexedDB indisponible : l'app continue en streaming */
      }
      emit("offlineaudio:change");
    }

    // ---------- Lecture ----------

    has(rec, s, a) {
      return this.idx.has(keyOf(rec, s, a));
    }

    async getUrl(rec, s, a) {
      const key = keyOf(rec, s, a);
      const info = this.idx.get(key);
      if (!info) return null;
      try {
        const blob = await this._run(["ayat"], "readonly", (tx) => tx.objectStore("ayat").get(key));
        if (!blob) {
          this.idx.delete(key);
          return null;
        }
        const now = Date.now();
        if (now - info.u > TOUCH_MS) {
          info.u = now;
          this._run(["verses"], "readwrite", (tx) => tx.objectStore("verses").put(info, key)).catch(() => {});
        }
        return URL.createObjectURL(blob);
      } catch {
        return null;
      }
    }

    // État d'un ensemble de versets : { total, have, manual, missing: [{s,a}] }
    status(rec, list) {
      let have = 0;
      let manual = 0;
      const missing = [];
      for (const { s, a } of list) {
        const info = this.idx.get(keyOf(rec, s, a));
        if (!info) missing.push({ s, a });
        else {
          have++;
          if (info.m === MODE_MANUAL) manual++;
        }
      }
      return { total: list.length, have, manual, missing };
    }

    surahList(s, count) {
      return Array.from({ length: count }, (_, i) => ({ s, a: i + 1 }));
    }

    // ---------- Téléchargement ----------

    cancel() {
      this.job?.ctrl.abort();
    }

    // mode : "manual" | "auto". Retourne "ok" | "cancel" | "fail" | "busy"
    async download(rec, list, mode = "manual", onProgress) {
      const wanted = mode === "manual" ? MODE_MANUAL : MODE_AUTO;

      if (this.job) {
        if (wanted === MODE_MANUAL && this.job.mode === MODE_AUTO) {
          this.cancel();
          await this.job.promise.catch(() => {});
        } else {
          return "busy";
        }
      }

      const todo = [];
      const promote = [];
      for (const v of list) {
        const info = this.idx.get(keyOf(rec, v.s, v.a));
        if (!info) todo.push(v);
        else if (wanted === MODE_MANUAL && info.m === MODE_AUTO) promote.push(keyOf(rec, v.s, v.a));
      }

      if (promote.length) await this._promote(promote);
      if (!todo.length) {
        emit("offlineaudio:change");
        return "ok";
      }

      const ctrl = new AbortController();
      const single = list.length && list.every((v) => v.s === list[0].s) ? list[0].s : null;
      const job = { ctrl, mode: wanted, rec, surah: single, done: 0, total: todo.length, promise: null };
      this.job = job;
      emit("offlineaudio:progress");
      job.promise = this._work(job, todo, onProgress);
      const res = await job.promise;
      emit("offlineaudio:change");
      return res;
    }

    async _promote(keys) {
      const now = Date.now();
      await this._run(["verses"], "readwrite", (tx) => {
        const st = tx.objectStore("verses");
        for (const k of keys) {
          const info = this.idx.get(k);
          if (!info) continue;
          info.m = MODE_MANUAL;
          info.u = now;
          st.put(info, k);
        }
      });
    }

    async _work(job, todo, onProgress) {
      navigator.storage?.persist?.().catch?.(() => {});
      let next = 0;
      let failed = false;
      const { ctrl, rec } = job;

      const worker = async () => {
        while (!ctrl.signal.aborted && !failed) {
          const v = todo[next++];
          if (!v) return;
          const key = keyOf(rec, v.s, v.a);
          let blob = null;
          for (let t = 0; t < RETRIES && !blob; t++) {
            try {
              const r = await fetch(`${BASE_URL}${rec}/${pad3(v.s)}${pad3(v.a)}.mp3`, { signal: ctrl.signal });
              if (!r.ok) throw new Error(String(r.status));
              blob = await r.blob();
              if (!blob.size) blob = null;
            } catch {
              if (ctrl.signal.aborted) return;
              await new Promise((res) => setTimeout(res, 800 * (t + 1)));
            }
          }
          if (!blob) {
            failed = true;
            return;
          }
          const info = { m: job.mode, u: Date.now(), z: blob.size };
          try {
            await this._run(["ayat", "verses"], "readwrite", (tx) => {
              tx.objectStore("ayat").put(blob, key);
              return tx.objectStore("verses").put(info, key);
            });
          } catch {
            failed = true; // stockage plein ou refusé
            return;
          }
          this.idx.set(key, info);
          job.done++;
          onProgress?.(job);
          emit("offlineaudio:progress");
        }
      };

      try {
        await Promise.all(Array.from({ length: PARALLEL }, worker));
      } finally {
        this.job = null;
      }
      if (ctrl.signal.aborted) return "cancel";
      return failed ? "fail" : "ok";
    }

    // ---------- Suppression ----------

    async _removeKeys(keys) {
      if (!keys.length) return 0;
      await this._run(["ayat", "verses"], "readwrite", (tx) => {
        const a = tx.objectStore("ayat");
        const v = tx.objectStore("verses");
        for (const k of keys) {
          a.delete(k);
          v.delete(k);
        }
      });
      keys.forEach((k) => this.idx.delete(k));
      emit("offlineaudio:change");
      return keys.length;
    }

    _keysWhere(pred) {
      const out = [];
      for (const [k, info] of this.idx) if (pred(parseKey(k), info)) out.push(k);
      return out;
    }

    removeSurah(rec, s) {
      return this._removeKeys(this._keysWhere((p) => p.rec === rec && p.s === s));
    }

    removeAuto(rec) {
      return this._removeKeys(this._keysWhere((p, i) => i.m === MODE_AUTO && (!rec || p.rec === rec)));
    }

    removeAll(rec) {
      return this._removeKeys(this._keysWhere((p) => !rec || p.rec === rec));
    }

    // Supprime les téléchargements automatiques non écoutés depuis 15 jours
    async cleanup() {
      const limit = Date.now() - AUTO_TTL_MS;
      return this._removeKeys(this._keysWhere((p, i) => i.m === MODE_AUTO && i.u < limit));
    }

    // ---------- Statistiques ----------

    // Résumé d'un récitateur : totaux + une ligne par sourate
    summary(rec) {
      const bySurah = new Map();
      let verses = 0;
      let bytes = 0;
      let auto = 0;
      for (const [k, info] of this.idx) {
        const p = parseKey(k);
        if (p.rec !== rec) continue;
        verses++;
        bytes += info.z || 0;
        if (info.m === MODE_AUTO) auto++;
        let row = bySurah.get(p.s);
        if (!row) bySurah.set(p.s, (row = { s: p.s, count: 0, bytes: 0, auto: 0, manual: 0 }));
        row.count++;
        row.bytes += info.z || 0;
        if (info.m === MODE_AUTO) row.auto++;
        else row.manual++;
      }
      return { verses, bytes, auto, surahs: [...bySurah.values()].sort((x, y) => x.s - y.s) };
    }

    // Tous les récitateurs ayant des données : [{ rec, verses, bytes }]
    reciters() {
      const map = new Map();
      for (const [k, info] of this.idx) {
        const { rec } = parseKey(k);
        const r = map.get(rec) || { rec, verses: 0, bytes: 0 };
        r.verses++;
        r.bytes += info.z || 0;
        map.set(rec, r);
      }
      return [...map.values()];
    }
  }

  // ============================================================
  //  2. ÉCRAN DE GESTION (overlay « offline »)
  // ============================================================

  const mb = (bytes) =>
    bytes >= 1073741824 ? `${(bytes / 1073741824).toFixed(1)} GB` : `${(bytes / 1048576).toFixed(1)} MB`;
  const ltr = (text) => `<bdi dir="ltr">${text}</bdi>`; // un nombre ou une taille isolés
  // Fraction « téléchargés / total » : se lit de droite à gauche en arabe (131 / 286 → 131 en premier)
  const frac = (a, b) => `<bdi dir="rtl">${a} / ${b}</bdi>`;

  function reciterName(rec) {
    const cfg = window.RIWAYAT_CONFIG || {};
    for (const riwaya of Object.values(cfg)) {
      const found = riwaya.reciters?.find((r) => r.id === rec);
      if (found) return found.name;
    }
    return rec;
  }

  class OfflineAudioManager {
    constructor(store) {
      this.store = store;
      this.root = null;
      this.overlayEl = null;
      this.returnTo = null; // overlay d'où l'on vient (audio, mémorisation, réglages…)
      window.addEventListener("offlineaudio:change", () => this._renderIfOpen());
      window.addEventListener("offlineaudio:progress", () => this._updateJob());
      if (typeof APP_EVENTS !== "undefined") {
        window.addEventListener(APP_EVENTS.overlayClosed, (e) => this._onOverlayClosed(e.detail?.overlay));
      }
    }

    open() {
      const om = window.overlayManager;
      if (!om) return;
      const from = om.currentOverlay;
      this.returnTo = from && from !== "offline" ? from : null;
      om.closeMenu?.();
      const overlay = om.lazyLoadOverlay("offline");
      if (!overlay?.content) return;
      this.root = overlay.content;
      this.overlayEl = overlay.element;
      this._render();
      om.showOverlay("offline");
    }

    // Fermeture de l'écran : on revient à l'écran d'origine
    _onOverlayClosed(name) {
      if (name !== "offline" || !this.returnTo) return;
      const target = this.returnTo;
      this.returnTo = null;
      setTimeout(() => {
        const om = window.overlayManager;
        if (!om || om.currentOverlay) return; // un autre écran s'est ouvert entre-temps
        if (target === "audio") window.quranAudioPlayer?.showOverlay();
        else if (target === "settings") om.showSettings();
        else om.showOverlay(target);
      }, 0);
    }

    _isOpen() {
      return !!this.root && !!this.overlayEl?.classList.contains("show");
    }

    _renderIfOpen() {
      if (this._isOpen()) this._render();
    }

    _currentRec() {
      const player = window.quranAudioPlayer;
      if (player?.currentReciter?.id) return player.currentReciter.id;
      const riwaya = player?.currentRiwaya || window.ACTIVE_RIWAYA || "hafs";
      const saved = window.quranApp?.getPreference?.(`reciter_${riwaya}`);
      return saved || window.RIWAYAT_CONFIG?.[riwaya]?.reciters?.[0]?.id || null;
    }

    async _storageLine() {
      try {
        const { usage, quota } = await navigator.storage.estimate();
        return `💾 المستخدم من التطبيق: ${ltr(mb(usage))} من ${ltr(mb(quota))}`;
      } catch {
        return "";
      }
    }

    _surahRow(rec, r) {
      const info = window.quranCalculator?.getSurah?.(r.s);
      const total = info?.verses_count || 0;
      const tag = r.auto && !r.manual ? "تلقائي" : r.auto ? "مختلط" : "يدوي";
      // Reprise proposée seulement pour un téléchargement manuel incomplet
      const resumable = total && r.manual > 0 && r.count < total;
      return `
        <div class="offline-row">
          <div class="offline-row-main">
            <span class="offline-row-name">${r.s}. ${info?.name || `سورة ${r.s}`}</span>
            <span class="offline-row-meta">${frac(r.count, total || "?")} آية • ${ltr(mb(r.bytes))}</span>
          </div>
          <span class="offline-tag${tag === "يدوي" ? "" : " auto"}">${tag}</span>
          ${resumable ? `<span class="offline-row-progress" data-rec="${rec}" data-surah="${r.s}" hidden></span><button type="button" class="offline-resume" data-act="download" data-rec="${rec}" data-surah="${r.s}" aria-label="استئناف">⬇️</button>` : ""}
          <button type="button" class="offline-del" data-act="del-surah" data-rec="${rec}" data-surah="${r.s}" aria-label="حذف">🗑️</button>
        </div>`;
    }

    // Sourates sans aucun verset téléchargé pour le récitateur actif (liste « autres sourates »)
    _remoteRows(rec, downloadedSurahs) {
      const all = window.quranCalculator?.getAllSurahs?.() || [];
      const rows = all
        .filter((su) => !downloadedSurahs.has(su.s_id))
        .map(
          (su) => `
          <div class="offline-row">
            <div class="offline-row-main">
              <span class="offline-row-name">${su.s_id}. ${su.name}</span>
              <span class="offline-row-meta">${ltr(String(su.verses_count))} آية</span>
            </div>
            <span class="offline-row-progress" data-rec="${rec}" data-surah="${su.s_id}" hidden></span>
            <button type="button" class="offline-resume" data-act="download" data-rec="${rec}" data-surah="${su.s_id}" aria-label="تحميل">⬇️</button>
          </div>`,
        );
      if (!rows.length) return "";
      return `
        <details class="offline-remote">
          <summary class="offline-remote-head">⬇️ تحميل سور أخرى (${rows.length})</summary>
          <div class="offline-list">${rows.join("")}</div>
        </details>`;
    }

    _render() {
      if (!this.root) return;
      const st = this.store;
      const active = this._currentRec();

      // Récitateurs ayant des données : le récitateur actif d'abord, puis par taille décroissante
      const list = st.reciters();
      if (active && !list.some((r) => r.rec === active)) list.push({ rec: active, verses: 0, bytes: 0 });
      list.sort((x, y) => (y.rec === active) - (x.rec === active) || y.bytes - x.bytes);
      const totalBytes = list.reduce((n, r) => n + r.bytes, 0);
      const totalVerses = list.reduce((n, r) => n + r.verses, 0);
      const autoCount = list.reduce((n, r) => n + st.summary(r.rec).auto, 0);

      const blocks = list
        .map((r) => {
          const sum = st.summary(r.rec);
          return `
          <details class="offline-reciter-block"${r.rec === active ? " open" : ""}>
            <summary class="offline-reciter-head">
              <span class="offline-reciter-name">${reciterName(r.rec)}${r.rec === active ? ' <span class="offline-tag">الحالي</span>' : ""}</span>
              <span class="offline-row-meta">${ltr(String(r.verses))} آية • ${ltr(mb(r.bytes))}</span>
              <button type="button" class="offline-del" data-act="del-rec" data-rec="${r.rec}" aria-label="حذف كل تحميلات هذا القارئ">🗑️</button>
            </summary>
            <div class="offline-list">${sum.surahs.map((row) => this._surahRow(r.rec, row)).join("")}</div>
            ${r.rec === active ? this._remoteRows(r.rec, new Set(sum.surahs.map((x) => x.s))) : ""}
          </details>`;
        })
        .join("");

      this.root.innerHTML = `
        <div class="offline-wrap">
          <div class="offline-summary">
            <div class="offline-usage">📦 ${ltr(String(totalVerses))} آية • ${ltr(mb(totalBytes))}</div>
            <div class="offline-free" id="offlineStorage"></div>
          </div>

          <div class="offline-job" id="offlineJob" hidden></div>

          <div class="offline-actions">
            <button type="button" class="offline-btn" data-act="clear-auto" ${autoCount ? "" : "disabled"}>
              🧹 حذف التحميلات التلقائية (${autoCount})
            </button>
            <button type="button" class="offline-btn danger" data-act="clear-all" ${totalVerses ? "" : "disabled"}>
              🗑️ حذف كل التحميلات
            </button>
          </div>

          <p class="offline-hint">التحميلات التلقائية (الحفظ) تُحذف بعد 15 يومًا من عدم الاستماع إليها.</p>

          ${blocks || '<div class="empty-message">لا توجد تحميلات</div>'}
        </div>`;

      this._bind();
      this._updateJob();
      this._storageLine().then((t) => {
        const el = this.root?.querySelector("#offlineStorage");
        if (el) el.innerHTML = t;
      });
    }

    _bind() {
      const st = this.store;
      const confirm = (msg) => window.overlayManager?.showConfirm?.(msg) ?? Promise.resolve(false);
      const toast = (m) => window.quranApp?.showToast?.(m);

      this.root.querySelector(".offline-wrap").addEventListener("click", async (e) => {
        const btn = e.target.closest("[data-act]");
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation(); // le bouton est parfois dans un <summary>
        const { act, rec } = btn.dataset;
        const surah = Number(btn.dataset.surah);

        if (act === "del-surah") {
          const name = window.quranCalculator?.getSurah?.(surah)?.name || `سورة ${surah}`;
          if (await confirm(`حذف تحميل «${name}»؟`)) st.removeSurah(rec, surah);
        } else if (act === "del-rec") {
          if (await confirm(`حذف كل تحميلات «${reciterName(rec)}»؟`)) st.removeAll(rec);
        } else if (act === "clear-auto") {
          if (await confirm("حذف كل التحميلات التلقائية؟")) st.removeAuto();
        } else if (act === "clear-all") {
          if (await confirm("حذف كل التحميلات الصوتية؟")) st.removeAll();
        } else if (act === "download") {
          if (!navigator.onLine) return toast("✈️ تحقق من الاتصال بالإنترنت");
          const total = window.quranCalculator?.getSurah?.(surah)?.verses_count;
          if (!total) return;
          const res = await st.download(rec, st.surahList(surah, total), "manual");
          if (res === "ok") toast("✅ تم التحميل");
          else if (res === "fail") toast("⚠️ تعذر إكمال التحميل، أعد المحاولة");
          else if (res === "busy") toast("⏳ تحميل آخر قيد التنفيذ");
        }
      });
    }

    _updateJob() {
      const el = this.root?.querySelector("#offlineJob");
      if (!el) return;
      const job = this.store.job;
      // Progression sur la ligne de la sourate concernée (seulement les lignes touchées)
      (this._shownProg || []).forEach((n) => {
        n.hidden = true;
        if (n.nextElementSibling?.dataset.act === "download") n.nextElementSibling.hidden = false;
      });
      this._shownProg = [];
      if (job?.surah) {
        const n = this.root.querySelector(`.offline-row-progress[data-rec="${job.rec}"][data-surah="${job.surah}"]`);
        if (n) {
          n.hidden = false;
          n.textContent = `⏳ ${job.done} / ${job.total}`;
          if (n.nextElementSibling?.dataset.act === "download") n.nextElementSibling.hidden = true;
          this._shownProg.push(n);
        }
      }
      if (!job) {
        el.hidden = true;
        return;
      }
      el.hidden = false;
      const pct = job.total ? Math.round((job.done / job.total) * 100) : 0;
      el.innerHTML = `
        <div class="offline-job-text">⏳ ${job.mode === MODE_AUTO ? "تحميل تلقائي" : "تحميل"}: ${frac(job.done, job.total)}</div>
        <div class="offline-bar"><span style="width:${pct}%"></span></div>
        <button type="button" class="offline-btn" id="offlineCancel">إلغاء</button>`;
      el.querySelector("#offlineCancel")?.addEventListener("click", () => this.store.cancel());
    }
  }

  // ---------- Démarrage ----------

  const store = new OfflineAudioStore();
  const manager = new OfflineAudioManager(store);

  window.offlineAudio = {
    ready: store.ready,
    has: (rec, s, a) => store.has(rec, s, a),
    getUrl: (rec, s, a) => store.getUrl(rec, s, a),
    status: (rec, list) => store.status(rec, list),
    surahList: (s, count) => store.surahList(s, count),
    download: (rec, list, mode, cb) => store.download(rec, list, mode, cb),
    cancel: () => store.cancel(),
    removeSurah: (rec, s) => store.removeSurah(rec, s),
    summary: (rec) => store.summary(rec),
    get job() {
      return store.job;
    },
    openManager: () => manager.open(),
    _store: store, // pour les tests
  };
})();
