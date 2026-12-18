// ============================================================
//  FICHIER : quran-audio.js
//  Rôle : lecteur audio des versets (EveryAyah), surlignage,
//         mini-barre, notification Cordova, minuterie, mémorisation
// ============================================================

const SPINNER_HTML = '<span class="spinner small"></span>';
const SVG = Object.freeze({
  play: `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><polygon points="8 6 18 12 8 18"/></svg>`,
  repeat: `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="m3.512 6.19 1.492-1.492-1.297-1.297L0 7.107l3.707 3.707 1.297-1.297-1.492-1.492h17.356V12h1.835V6.19Zm16.781 6.996-1.297 1.297 1.492 1.492H3.132V12H1.297v5.81h19.191l-1.492 1.492 1.297 1.297L24 16.893Z"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><rect x="7" y="6" width="3" height="12"/><rect x="14" y="6" width="3" height="12"/></svg>`,
});

const RIWAYAT_CONFIG = (window.RIWAYAT_CONFIG = {
  hafs: {
    label: "حفص",
    reciters: [
      { id: "Ibrahim_Akhdar_32kbps", name: "إبراهيم الأخضر" },
      { id: "Abu_Bakr_Ash-Shaatree_64kbps", name: "أبو بكر الشاطري" },
      {
        id: "Ahmed_ibn_Ali_al-Ajamy_64kbps_QuranExplorer.Com",
        name: "أحمد العجمي",
      },
      { id: "Ahmed_Neana_128kbps", name: "أحمد نعينة" },
      { id: "Akram_AlAlaqimy_128kbps", name: "أكرم العلاقمي" },
      { id: "Ayman_Sowaid_64kbps", name: "أيمن سويد" },
      { id: "Parhizgar_48kbps", name: "پرهیزگار" },
      { id: "Khaalid_Abdullaah_al-Qahtaanee_192kbps", name: "خالد القحطاني" },
      { id: "khalefa_al_tunaiji_64kbps", name: "خليفة الطنيجي" },
      { id: "Ghamadi_40kbps", name: "سعد الغامدي" },
      { id: "Saood_ash-Shuraym_64kbps", name: "سعود الشريم" },
      { id: "Sahl_Yassin_128kbps", name: "سهل ياسين" },
      { id: "Salah_Al_Budair_128kbps", name: "صالح البدير" },
      { id: "Salaah_AbdulRahman_Bukhatir_128kbps", name: "صلاح بوخاطر" },
      {
        id: "Abdul_Basit_Murattal_64kbps",
        name: "عبد الباسط عبد الصمد — مرتل",
      },
      {
        id: "Abdul_Basit_Mujawwad_128kbps",
        name: "عبد الباسط عبد الصمد — مجوّد",
      },
      { id: "Abdurrahmaan_As-Sudais_64kbps", name: "عبد الرحمن السديس" },
      { id: "Abdullaah_3awwaad_Al-Juhaynee_128kbps", name: "عبدالله الجهني" },
      { id: "Abdullah_Basfar_64kbps", name: "عبدالله بصفر" },
      { id: "Abdullah_Matroud_128kbps", name: "عبدالله مطرود" },
      { id: "aziz_alili_128kbps", name: "عزيز العليلي" },
      { id: "Hudhaify_64kbps", name: "علي الحذيفي" },
      { id: "Ali_Jaber_64kbps", name: "علي جابر" },
      { id: "Ali_Hajjaj_AlSuesy_128kbps", name: "علي حجاج السويسي" },
      { id: "Fares_Abbad_64kbps", name: "فارس عباد" },
      { id: "Karim_Mansoori_40kbps", name: "كريم منصوري" },
      { id: "Maher_AlMuaiqly_64kbps", name: "ماهر المعيقلي" },
      { id: "Muhsin_Al_Qasim_192kbps", name: "محسن القاسم" },
      { id: "Mohammad_al_Tablaway_64kbps", name: "محمد الطبلاوي" },
      { id: "Muhammad_Ayyoub_64kbps", name: "محمد أيوب" },
      { id: "Muhammad_Jibreel_64kbps", name: "محمد جبريل" },
      { id: "mahmoud_ali_al_banna_32kbps", name: "محمود علي البنا" },
      { id: "Mustafa_Ismail_48kbps", name: "مصطفى إسماعيل" },
      { id: "Husary_64kbps", name: "محمود خليل الحصري — مرتل" },
      { id: "Husary_Mujawwad_64kbps", name: "محمود خليل الحصري — مجوّد" },
      { id: "Husary_Muallim_128kbps", name: "محمود خليل الحصري — معلم" },
      { id: "Menshawi_32kbps", name: "محمد صديق المنشاوي — مرتل" },
      { id: "Minshawy_Mujawwad_64kbps", name: "محمد صديق المنشاوي — مجوّد" },
      { id: "Minshawy_Teacher_128kbps", name: "محمد صديق المنشاوي — معلم" },
      { id: "Nasser_Alqatami_128kbps", name: "ناصر القطامي" },
      { id: "Nabil_Rifa3i_48kbps", name: "نبيل الرفاعي" },
      { id: "Hani_Rifai_64kbps", name: "هاني الرفاعي" },
      { id: "Yasser_Ad-Dussary_128kbps", name: "ياسر الدوسري" },
      { id: "Yaser_Salamah_128kbps", name: "ياسر سلامة" },
    ],
  },
  warsh: {
    label: "ورش",
    reciters: [
      {
        id: "warsh/warsh_Abdul_Basit_128kbps",
        name: "عبد الباسط عبد الصمد — ورش",
      },
    ],
  },
  qaloon: {
    label: "قالون",
    reciters: [
      { id: "warsh/warsh_ibrahim_aldosary_128kbps", name: "إبراهيم الدوسري" },
      { id: "warsh/warsh_yassin_al_jazaery_64kbps", name: "ياسين الجزائري" },
    ],
  },
});

const MEM_OPTIONS = {
  perVerse: [1, 3, 5, 10],
  passes: [1, 3, 5, 10],
  pause: [0, "half", "same", "one_and_half"],
};
const normalizeMemCfg = (saved = {}) => ({
  perVerse: MEM_OPTIONS.perVerse.includes(saved.perVerse) ? saved.perVerse : 1,
  passes: MEM_OPTIONS.passes.includes(saved.passes) ? saved.passes : 1,
  pause: MEM_OPTIONS.pause.includes(saved.pause) ? saved.pause : 0,
});
const loadMemCfg = () =>
  normalizeMemCfg(window.quranApp.getPreferenceJSON("memorize", {}) || {});
const saveMemCfg = (cfg) => window.quranApp.setPreferenceJSON("memorize", cfg);

class QuranAudioPlayer {
  constructor() {
    this.currentRiwaya = window.ACTIVE_RIWAYA || "hafs";
    this.currentReciter = null;

    this.currentSurah = null;
    this.currentAyah = null;
    this.totalAyahs = 0;
    this.isPlaying = false;
    this.isStopped = true;

    this.repeatMode = 0;
    this.playbackRate = 1;
    this.speedOptions = [0.75, 1.0, 1.25, 1.5];
    this.currentSpeedIndex = 1;

    this.audioA = new Audio();
    this.audioB = new Audio();
    this.audioA.preload = "auto";
    this.audioB.preload = "auto";
    this.audioElement = this.audioA;

    this.miniBar = null;
    this.fabBtn = null;
    this.elements = {};

    this.ayaCoords = null;
    this.ayaCoordsLoaded = false;
    this._ayaIndex = null;
    this._ayaByPage = null;

    this._isTransitioning = false;
    this._isStarting = false;
    this._netRetry = 0;

    this._musicControlsReady = false;
    this._musicControlsInitDone = false;
    this._musicControlsRetryCount = 0;
    this._musicControlsRetryTimer = null;
    this._killTimers = [];
    this._notificationCreated = false;
    this._notifKey = null;
    this._notifPermAsked = false;

    this._inited = false;
    this._boundListeners = { audio: {} };
    this.hasError = false;
    this._autoNavigate = false;
    this._overlayEventsAttached = false;

    this._sleepEndsAt = 0;
    this._sleepSurahEnd = false;
    this._sleepPending = 0;
    this._sleepChoice = 0;
    this._sleepTimeout = null;
    this._sleepTick = null;

    this._singleAyaMode = false;
    this._singleSurah = 0;
    this._mem = null;
    this._memTimer = null;
    this._memInternal = false;

    this.offline = window.offlineAudio;
    this._blobUrl = null;
    this.offline.ready.then(() => this._updateOfflineUI());
    window.addEventListener("offlineaudio:change", () =>
      this._updateOfflineUI(),
    );
    window.addEventListener("offlineaudio:progress", () =>
      this._updateOfflineUI(),
    );
  }

  // ---------- Helpers ----------

  _clearKillTimers() {
    while (this._killTimers.length) clearTimeout(this._killTimers.pop());
  }

  _clearMemTimer() {
    clearTimeout(this._memTimer);
    this._memTimer = null;
  }

  _syncSurahAyaSelects() {
    CustomSelect.set("surahSelectAudio", this.currentSurah);
    CustomSelect.set("ayaSelectAudio", this.currentAyah);
  }

  _refreshDisplay() {
    this._updateCurrentDisplay();
    this._updateUI();
  }

  _setRateOnElement(el) {
    if (el) {
      el.defaultPlaybackRate = this.playbackRate;
      el.playbackRate = this.playbackRate;
    }
  }

  _loadRepeatPreference() {
    return parseInt(window.quranApp.getPreference("repeat", "0"), 10) || 0;
  }

  _loadRatePreference() {
    return parseFloat(window.quranApp.getPreference("rate")) || 1.0;
  }

  _clearSingleAya() {
    this._singleAyaMode = false;
  }

  // ---------- Surlignage ----------

  _applyHighlight() {
    if (!this.ayaCoordsLoaded) {
      window.quranReader?.clearHighlight();
      return;
    }
    const rects = this._getAyaRects(this.currentSurah, this.currentAyah);
    if (!rects?.length) {
      window.quranReader?.clearHighlight();
      return;
    }
    const ayaPage = rects[0]?.p;
    const reader = window.quranReader;
    if (
      ayaPage &&
      ayaPage !== reader?.currentPage &&
      reader?.readingMode !== "scroll"
    ) {
      if (this._autoNavigate) {
        window.quranApp?.goToPage(ayaPage);
        if (reader?.currentPage === ayaPage)
          this._performHighlight(rects, ayaPage);
      } else reader?.clearHighlight();
      return;
    }
    this._performHighlight(rects, ayaPage);
  }

  _performHighlight(rects, ayaPage) {
    const reader = window.quranReader;
    if (!reader) return;
    const waitForImage = (callback) => {
      if (reader.readingMode !== "book") {
        callback();
        return;
      }
      const wrapper = reader.elements?.pageScroll?.querySelector(
        `.page-wrapper[data-page="${ayaPage}"]`,
      );
      const img = wrapper?.querySelector("img");
      if (img && img.complete && img.naturalWidth > 0) callback();
      else if (img)
        img.addEventListener("load", () => callback(), { once: true });
      else callback();
    };
    waitForImage(() =>
      reader.highlightAya(this.currentSurah, this.currentAyah, rects),
    );
  }

  _ensureHighlight() {
    this._autoNavigate = true;
    this._applyHighlight();
    this._autoNavigate = false;
  }

  _afterNavigate() {
    this.isStopped = false;
    this._isTransitioning = false;
    this._refreshDisplay();
    this._ensureHighlight();
    this._showMiniBar();
    if (this.audioElement?.dataset?.basmala !== "true") {
      this._updateMediaNotification();
    }
  }

  _onProgressInput(e) {
    const dur = this.audioElement.duration;
    if (dur) this.audioElement.currentTime = (e.target.value / 100) * dur;
  }

  _showOfflineError() {
    this._showStatus("❌ لا يوجد اتصال بالإنترنت", true);
  }

  _canPlay() { return navigator.onLine || this._surahOfflineState()?.have > 0; }

  // ---------- Initialisation ----------

  async init() {
    if (this._inited) return;
    this._inited = true;

    this._buildMiniBar();
    this._buildFab();
    await this._loadAyaCoords();
    this._setupAudioEvents();
    this._setupMiniBarEvents();

    this._applyRate(this._loadRatePreference());
    this.repeatMode = this._loadRepeatPreference();

    this._setupOnlineOffline();
    this._initMusicControls();
    document.addEventListener("deviceready", () => this._initMusicControls());
    window.addEventListener(APP_EVENTS.prefsImported, () =>
      this._reloadPreferences(),
    );
  }

  _cacheElements() {
    const ids = {
      overlay: "audioOverlay",
      closeBtn: "closeAudioBtn",
      reciterSelect: "reciterSelect",
      surahSelect: "surahSelectAudio",
      ayaSelect: "ayaSelectAudio",
      pageSelect: "pageSelectAudio",
      overlaySpeedBtn: "overlaySpeedBtn",
      playPauseBtn: "playPauseBtn",
      stopBtn: "stopBtn",
      prevSurahBtn: "prevSurahBtn",
      nextSurahBtn: "nextSurahBtn",
      prevAyahBtn: "prevAyahBtn",
      nextAyahBtn: "nextAyahBtn",
      progressBar: "audioProgress",
      currentTime: "audioCurrentTime",
      duration: "audioDuration",
      repeatBtn: "repeatBtn",
      rateSelect: "rateSelect",
      status: "audioStatus",
      currentDisplay: "currentSurahDisplay",
      sleepBtn: "sleepBtn",
    };
    this.elements = Object.fromEntries(
      Object.entries(ids).map(([key, id]) => [
        key,
        document.getElementById(id),
      ]),
    );
    this.overlay = this.elements.overlay;
  }

  // ---------- Notification (MusicControls) ----------

  _initMusicControls() {
    if (this._musicControlsInitDone && this._musicControlsReady) return;
    if (!window.MusicControls) {
      this._scheduleMusicControlsRetry();
      return;
    }

    try {
      window.MusicControls.subscribe((event) => {
        let message;
        try {
          message =
            typeof event === "string"
              ? JSON.parse(event).message
              : event.message;
        } catch {
          message = event;
        }

        switch (message) {
          case "music-controls-next":
          case "music-controls-next-click":
            this.nextAyah();
            break;
          case "music-controls-previous":
          case "music-controls-previous-click":
            this.prevAyah();
            break;
          case "music-controls-pause":
          case "music-controls-pause-click":
          case "music-controls-headset-unplugged":
            this.pause();
            this._updateMediaNotification();
            break;
          case "music-controls-play":
          case "music-controls-play-click":
            this.play();
            break;
          case "music-controls-toggle-play-pause":
            this.togglePlay();
            break;
          case "music-controls-destroy":
          case "music-controls-notification-dismissed":
          case "music-controls-close":
            this.stop();
            break;
          default:
            break;
        }
      });
      window.MusicControls.listen();
      this._musicControlsReady = true;
      this._musicControlsInitDone = true;
      this._musicControlsRetryCount = 0;
    } catch {
      this._scheduleMusicControlsRetry();
    }
  }

  _scheduleMusicControlsRetry() {
    if (this._musicControlsRetryTimer || this._musicControlsRetryCount >= 10)
      return;
    const delays = [500, 500, 1000, 1000, 2000, 2000, 3000, 3000, 5000, 5000];
    const delay = delays[this._musicControlsRetryCount] || 5000;
    this._musicControlsRetryCount++;
    this._musicControlsRetryTimer = setTimeout(() => {
      this._musicControlsRetryTimer = null;
      this._initMusicControls();
    }, delay);
  }

  _killNotification() {
    try {
      window.MusicControls?.destroy(
        () => { },
        () => { },
      );
    } catch {
      /* déjà détruite */
    }
  }

  _destroyMediaNotification() {
    clearTimeout(this._musicControlsRetryTimer);
    this._musicControlsRetryTimer = null;
    this._clearKillTimers();

    if (!window.MusicControls) return;
    this._notificationCreated = false;
    this._notifKey = null;
    this._killNotification();

    for (const ms of [400, 1500, 5000]) {
      this._killTimers.push(
        setTimeout(() => this.isStopped && this._killNotification(), ms),
      );
    }
  }

  _updateMediaNotification() {
    if (this.isStopped || !this.currentSurah || !this.currentAyah) return;
    if (this.audioElement?.dataset?.basmala === "true") return;
    if (!this._musicControlsReady) this._initMusicControls();
    if (!window.MusicControls || !this._musicControlsReady) return;

    if (!this._notifPermAsked) {
      this._notifPermAsked = true;
      window.cordova?.plugins?.permissions?.requestPermission?.(
        "android.permission.POST_NOTIFICATIONS",
        () => { },
        () => { },
      );
    }

    const surahName = this._surah(this.currentSurah)?.name || "القرآن الكريم";
    const reciterName = this.currentReciter?.name || "قارئ";
    const track = `${this.currentSurah}.${surahName} - آية ${this.currentAyah}`;
    const key = `${track}|${reciterName}`;

    if (this._notificationCreated && this._notifKey === key) {
      try {
        window.MusicControls.updateIsPlaying?.(this.isPlaying);
      } catch { }
      return;
    }
    this._notifKey = key;
    this._notificationCreated = true;

    try {
      window.MusicControls.create(
        {
          track,
          artist: reciterName,
          album: "Holy Quran",
          cover: "media/icon-192.png",
          isPlaying: this.isPlaying,
          dismissable: true,
          hasPrev: true,
          hasNext: true,
          hasClose: true,
          ticker: `🎧 ${track}`,
        },
        () => {
          if (this.isStopped) this._killNotification();
        },
        () => { },
      );
    } catch {
      this._notificationCreated = false;
    }
  }

  // ---------- Mémorisation / répétition ----------

  _memExit() {
    this._clearMemTimer();
    this._mem = null;
    this._memInternal = false;
  }

  _memStepForward(s, a) {
    return a < window.AyaPicker.totalOf(s)
      ? { s, a: a + 1 }
      : { s: s + 1, a: 1 };
  }

  _memStepBack(s, a) {
    return a > 1
      ? { s, a: a - 1 }
      : { s: s - 1, a: window.AyaPicker.totalOf(s - 1) || 1 };
  }

  _memSpan(from, to) {
    if (!from || !to) return 0;
    if (from.s > to.s || (from.s === to.s && from.a > to.a)) return 0;
    if (from.s === to.s) return to.a - from.a + 1;
    let n = window.AyaPicker.totalOf(from.s) - from.a + 1;
    for (let s = from.s + 1; s < to.s; s++) n += window.AyaPicker.totalOf(s);
    return n + to.a;
  }

  _memSetPos(s, a) {
    this._memInternal = true;
    try {
      this._setSurah(s, a);
    } finally {
      this._memInternal = false;
    }
  }

  _memNext() {
    const m = this._mem;
    if (!m) return null;
    const s = this.currentSurah;
    const a = this.currentAyah;
    if (m.vDone + 1 < m.perVerse) return { s, a, kind: "verse" };
    if (s === m.to.s && a === m.to.a) {
      return m.pDone + 1 < m.passes
        ? { s: m.from.s, a: m.from.a, kind: "pass" }
        : null;
    }
    return { ...this._memStepForward(s, a), kind: "next" };
  }

  _memPauseMs() {
    const m = this._mem;
    if (!m?.pause) return 0;
    const factor = { half: 0.5, same: 1, one_and_half: 1.5 }[m.pause];
    if (factor) {
      const dur = (this.audioElement.duration || 3) / this.playbackRate;
      return Math.round(dur * factor * 1000);
    }
    return m.pause * 1000;
  }

  _memCommit(n) {
    const m = this._mem;
    if (!m || !n) return;
    if (n.kind === "verse") m.vDone++;
    else {
      m.vDone = 0;
      if (n.kind === "pass") m.pDone++;
    }
    this._memSetPos(n.s, n.a);
  }

  _memOnEnded() {
    const m = this._mem;
    if (!m) return;
    const n = this._memNext();
    if (!n) {
      this._memFinish();
      return;
    }
    const wait = this._memPauseMs();
    this._memCommit(n);
    if (wait > 0) {
      m.waiting = true;
      this._updateUI();
      this._memTimer = setTimeout(() => this._memPlayTarget(), wait);
    } else {
      this._memPlayTarget();
    }
  }

  _memPlayTarget() {
    this._clearMemTimer();
    if (!this._mem) return;
    this._mem.waiting = false;
    try {
      this.audioElement.currentTime = 0;
    } catch { }
    this.play();
  }

  _memSkip(dir) {
    const m = this._mem;
    if (!m) return;
    this._clearMemTimer();
    m.waiting = false;
    if (dir > 0) {
      m.vDone = m.perVerse - 1;
      const n = this._memNext();
      if (!n) {
        this._memFinish();
        return;
      }
      this._memCommit(n);
    } else {
      m.vDone = 0;
      if (!(this.currentSurah === m.from.s && this.currentAyah === m.from.a)) {
        const p = this._memStepBack(this.currentSurah, this.currentAyah);
        this._memSetPos(p.s, p.a);
      }
    }
    this._memPlayTarget();
  }

  _memFinish() {
    window.quranApp?.showToast?.("✅ تم إكمال المقطع");
    this._memExit();
    this.stop();
  }

  _memShort() {
    const m = this._mem;
    if (!m) return "";
    const n = this._memSpan(m.from, m.to);
    const perVerse = m.perVerse || 1;
    const passes = m.passes || 1;
    const total = n * perVerse * passes;
    const verseNow = (m.vDone || 0) + 1;
    const passNow = (m.pDone || 0) + 1;

    return `
      <div class="mem-summary-line" dir="rtl">(${n} آيات × ${perVerse}) × ${passes} = ${total} قراءات</div>
      <div class="mem-progress" dir="rtl">
        <span>تكرار الآية <bdi dir="rtl">${verseNow} من ${perVerse}</bdi></span>
        <span class="mem-sep"></span>
        <span>المقطع <bdi dir="rtl">${passNow} من ${passes}</bdi></span>
      </div>`;
  }

  async startMem(cfg) {
    if (!cfg?.from || !cfg?.to) return;
    this._clearSingleAya();
    await this.init();
    if (!this.currentReciter)
      this._selectReciter(
        window.quranApp.getPreference(`reciter_${this.currentRiwaya}`),
        false,
      );
    this._clearMemTimer();
    this._mem = { ...cfg, vDone: 0, pDone: 0, waiting: false };
    this._memSetPos(cfg.from.s, cfg.from.a);
    this._autoCacheRange(cfg.from, cfg.to);
    this.play();
    this._showMiniBar();
  }

  async _autoCacheRange(from, to) {
    const rec = this.currentReciter?.id;
    const n = this._memSpan(from, to);
    if (!rec || n <= 0 || !navigator.onLine) return;
    const list = [];
    let p = { s: from.s, a: from.a };
    for (let i = 0; i < n; i++) {
      list.push(p);
      p = this._memStepForward(p.s, p.a);
    }
    if (!this.offline.status(rec, list).missing.length) return;
    if (
      n > 60 &&
      !(await window.overlayManager.showConfirm(`تحميل ${n} آية ؟`))
    )
      return;
    this.offline.download(rec, list, "auto");
  }

  openMemorize() {
    if (this._mem) {
      window.overlayManager.showConfirm("إيقاف التكرار والحفظ؟").then((ok) => {
        if (ok) {
          this.stop();
          this.showMemDialog();
        }
      });
      return;
    }
    this.showMemDialog();
  }

  _memOverlayShow(html, bind) {
    const om = window.overlayManager;
    const overlay = om.lazyLoadOverlay("memorize");
    if (!overlay?.content) return;
    overlay.content.innerHTML = html;
    bind(overlay.content, () => om.closeOverlay("memorize"));
    om.showOverlay("memorize");
  }

  showMemDialog() {
    const cfg = loadMemCfg();
    const pos = window.AyaPicker.currentPos();
    const from = { s: pos.s, a: pos.a };
    const to = {
      s: pos.s,
      a: Math.min(window.AyaPicker.totalOf(pos.s) || 1, pos.a + 2),
    };
    const cmp = (x, y) => x.s - y.s || x.a - y.a;

    this._memOverlayShow(
      `<div class="mem-overlay-body">
        <div class="mem-label">تحديد البداية</div>
        ${window.AyaPicker.pairHtml("memFrom", from)}
        <div class="mem-label">تحديد النهاية</div>
        ${window.AyaPicker.pairHtml("memTo", to)}
        <div class="mem-summary" id="memSummary"></div>
        
           <!-- Bouton propre avec la classe CSS -->
        <div role="button" tabindex="0" class="mem-settings-btn" id="memEditBtn">
          ⚙ إعدادات التكرار
        </div>

        <button type="button" class="confirm-btn ok" id="memGo">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
            <polygon points="8 6 18 12 8 18"/>
          </svg> بدء التلاوة
        </button>

                     <div role="button" tabindex="0" class="mem-settings-btn" id="memOfflineBtn">
          📥 التحميلات (تلقائي، حذف بعد 15 يومًا)
        </div>

        
      </div>`,
      (dialog, cleanup) => {
        const summary = dialog.querySelector("#memSummary");
        const updateSummary = () => {
          const n = this._memSpan(from, to);
          summary.textContent = `(${n} آيات × ${cfg.perVerse}) × ${cfg.passes} = ${n * cfg.perVerse * cfg.passes} قراءات`;
        };

        let fromPair, toPair;
        const onChange = (changed) => {
          if (cmp(from, to) > 0) {
            if (changed === "memFrom") Object.assign(to, from);
            else Object.assign(from, to);
            fromPair.refresh();
            toPair.refresh();
          }
          updateSummary();
        };
        fromPair = window.AyaPicker.bindPair(dialog, "memFrom", from, onChange);
        toPair = window.AyaPicker.bindPair(dialog, "memTo", to, onChange);

        dialog.querySelector("#memEditBtn").addEventListener("click", () => {
          this._showMemSettings(cfg, updateSummary);
        });
        dialog
          .querySelector("#memOfflineBtn")
          .addEventListener("click", () => window.offlineAudio.openManager());

        dialog.querySelector("#memGo").addEventListener("click", () => {
          if (this._memSpan(from, to) <= 0) {
            window.quranApp?.showToast?.("نطاق غير صالح");
            return;
          }
          saveMemCfg(cfg);
          cleanup(null);
          this.startMem({ from: { ...from }, to: { ...to }, ...cfg });
        });

        updateSummary();
      },
    );
  }

  _showMemSettings(cfg, onUpdate) {
    let customOverlay = document.getElementById("memSettingsOverlay");
    if (customOverlay) customOverlay.remove();

    const PAUSE_LABELS = {
      0: "بدون انتظار",
      half: "½× الآية",
      same: "1× الآية",
      one_and_half: "1.5× الآية",
    };

    const chips = (key, values, fmt) =>
      `<div class="mem-chips" data-key="${key}">${values
        .map(
          (v) =>
            `<button type="button" class="mem-chip${String(v) === String(cfg[key]) ? " active" : ""}" data-v="${v}">${fmt(v)}</button>`,
        )
        .join("")}</div>`;

    customOverlay = document.createElement("div");
    customOverlay.id = "memSettingsOverlay";
    customOverlay.className = "mini-overlay show";
    customOverlay.innerHTML = `
      <div class="mini-overlay-content">
        <div class="mini-overlay-header">
          <span class="mini-overlay-title">إعدادات التكرار</span>
          <button type="button" class="close-btn" id="closeMemSettings">✕</button>
        </div>

        <!-- On utilise mini-overlay-body (fond blanc standard) -->
        <div class="mini-overlay-body" id="memSettingsBody">
          <div class="aya-label" style="margin-top: 8px;">تكرار الآية</div>
          ${chips("perVerse", MEM_OPTIONS.perVerse, (v) => `× ${v}`)}
          
          <div class="aya-label" style="margin-top: 16px;">تكرار المقطع</div>
          ${chips("passes", MEM_OPTIONS.passes, (v) => `× ${v}`)}
          
          <div class="aya-label" style="margin-top: 16px;">الانتظار بين التلاوات</div>
          ${chips("pause", MEM_OPTIONS.pause, (v) => PAUSE_LABELS[v])}
        </div>
      </div>
    `;
    document.body.appendChild(customOverlay);

    const body = customOverlay.querySelector("#memSettingsBody");

    body.querySelectorAll(".mem-chips").forEach((wrapEl) => {
      wrapEl.addEventListener("click", (e) => {
        const b = e.target.closest(".mem-chip");
        if (!b) return;
        const key = wrapEl.dataset.key;
        cfg[key] = MEM_OPTIONS[key].find((x) => String(x) === b.dataset.v);
        wrapEl
          .querySelectorAll(".mem-chip")
          .forEach((x) => x.classList.toggle("active", x === b));
        saveMemCfg(cfg);
        if (onUpdate) onUpdate();
      });
    });

    const close = () => customOverlay.remove();
    customOverlay
      .querySelector("#closeMemSettings")
      .addEventListener("click", close);
    customOverlay.addEventListener("click", (e) => {
      if (e.target === customOverlay) close();
    });
  }
  // ---------- Coordonnées des versets ----------

  async _loadAyaCoords() {
    if (this.ayaCoords) return;
    try {
      this.ayaCoords = await AppUtils.fetchJSON("./data/ayapage.json");
      this._ayaIndex = new Map();
      this._ayaByPage = new Map();
      for (const rect of this.ayaCoords) {
        const k = `${rect.s}:${rect.a}`;
        if (!this._ayaIndex.has(k)) this._ayaIndex.set(k, []);
        this._ayaIndex.get(k).push(rect);

        if (!this._ayaByPage.has(rect.p))
          this._ayaByPage.set(rect.p, new Set());
        this._ayaByPage.get(rect.p).add(k);
      }
      this.ayaCoordsLoaded = true;
    } catch {
      this.ayaCoordsLoaded = false;
    }
  }

  _getAyaRects(surah, ayah) {
    return this._ayaIndex?.get(`${surah}:${ayah}`) ?? null;
  }

  _getFirstAyahOfPage(page) {
    if (!this.ayaCoords) return null;
    const found = this.ayaCoords.find((r) => r.p === page);
    return found ? { surah: found.s, ayah: found.a } : null;
  }

  // ---------- Minuterie (إيقاف تلقائي) ----------

  setSleepTimer(value) {
    setTimeout(() => AppUtils.emit(APP_EVENTS.audioPrefsChanged), 0);
    this.cancelSleepTimer();
    this._sleepChoice = value || 0;
    if (!value) {
      window.quranApp?.showToast("⏱️ تم إلغاء الإيقاف التلقائي");
      this._updateSleepPill();
      return;
    }
    if (value === "surah") this._sleepSurahEnd = true;
    else if (this.isStopped) this._sleepPending = value;
    else this._startSleepCountdown(value);
    window.quranApp?.showToast(`⏱️ ${this.sleepLabel()}`);
    this._updateSleepPill();
  }

  _startSleepCountdown(minutes) {
    this._sleepEndsAt = Date.now() + minutes * 60000;
    this._sleepTimeout = setTimeout(
      () => this._checkSleep(),
      minutes * 60000 + 200,
    );
    clearInterval(this._sleepTick);
    this._sleepTick = setInterval(() => this._updateSleepPill(), 15000);
  }

  cancelSleepTimer() {
    clearInterval(this._sleepTick);
    clearTimeout(this._sleepTimeout);
    this._sleepTimeout = null;
    this._sleepEndsAt = 0;
    this._sleepSurahEnd = false;
    this._sleepPending = 0;
    this._sleepChoice = 0;
  }

  openSleepPicker() {
    this._showSleepPicker();
  }

  _updateSleepPill() {
    const btn = document.getElementById("sleepBtn");
    if (!btn) return;
    const active = !!(
      this._sleepEndsAt ||
      this._sleepSurahEnd ||
      this._sleepPending
    );
    const text = active ? this.sleepLabel() : "إيقاف تلقائي";
    const lbl = btn.querySelector("#sleepBtnLabel");
    if (lbl && lbl.textContent !== text) lbl.textContent = text;
    btn.classList.toggle("active", active);
  }

  sleepLabel() {
    if (this._sleepSurahEnd) return "نهاية السورة";
    if (this._sleepEndsAt) {
      const remaining = this._sleepEndsAt - Date.now();
      if (remaining <= 0) return "إيقاف تلقائي";
      return `متبقي ${Math.ceil(remaining / 60000)} دق`;
    }
    if (this._sleepPending) return `عند التشغيل: ${this._sleepPending} دق`;
    return "إيقاف تلقائي";
  }

  _checkSleep() {
    if (!this._sleepEndsAt || Date.now() < this._sleepEndsAt) return;
    this._sleepEndsAt = 0;
    this._sleepPending = 0;
    this._sleepSurahEnd = false;
    this._sleepChoice = 0;
    clearTimeout(this._sleepTimeout);
    this._sleepTimeout = null;
    clearInterval(this._sleepTick);
    this._sleepTick = null;
    this.stop();
    this._updateSleepPill();
    window.quranApp?.showToast("⏱️ تم إيقاف التشغيل تلقائياً");
  }

  // ---------- Overlay audio ----------

  renderAudioUI() {
    const riwayaLabel = RIWAYAT_CONFIG[this.currentRiwaya]?.label || "حفص";
    const coordsStatus =
      this.ayaCoordsLoaded === false
        ? '<div class="audio-warning">⚠️ بيانات تحديد الآيات غير متوفرة، لن يظهر التظليل</div>'
        : "";

    return     /* HTML */` 
      <div class="audio-body">
        ${coordsStatus}
        <div class="audio-select-row">
          ${CustomSelect.markup("reciterSelect", "اختر القارئ")}
        </div> 
        
        <div class="audio-select-row audio-select-grid">
          ${CustomSelect.markup("surahSelectAudio", APP_TEXTS.pickSurah)}
          ${CustomSelect.markup("ayaSelectAudio", APP_TEXTS.pickAyah)}
          ${CustomSelect.markup("pageSelectAudio", APP_TEXTS.pickPage)}
        </div>

        <div id="audioStatus" class="audio-status"></div>
        <div class="audio-progress-wrap">
          <span id="audioCurrentTime">0:00</span>
          <input type="range" id="audioProgress" class="audio-progress" value="0" min="0" max="100" step="0.1">
          <span id="audioDuration">0:00</span>
        </div>

        <div class="audio-controls">
          <button class="btn audio-btn speed-btn" id="overlaySpeedBtn" title="السرعة">1.0×</button>
          <button class="btn audio-btn" id="repeatBtn" title="تكرار">${SVG.repeat}</button>
          <button class="btn audio-btn" id="nextSurahBtn" title="السورة التالية">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><polygon points="12 6 20 12 12 18"/><line x1="21" y1="6" x2="21" y2="18" stroke="currentColor" stroke-width="2"/></svg>
          </button>
          <button class="btn audio-btn" id="nextAyahBtn" title="الآية التالية">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><polygon points="13 6 21 12 13 18"/><polygon points="3 6 11 12 3 18"/></svg>
          </button>
          <button class="btn audio-btn play-main-btn" id="playPauseBtn" title="تشغيل">${SVG.play}</button>
          <button class="btn audio-btn" id="prevAyahBtn" title="الآية السابقة">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><polygon points="11 6 3 12 11 18"/><polygon points="21 6 13 12 21 18"/></svg>
          </button>
          <button class="btn audio-btn" id="prevSurahBtn" title="السورة السابقة">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><polygon points="12 6 4 12 12 18"/><line x1="3" y1="6" x2="3" y2="18" stroke="currentColor" stroke-width="2"/></svg>
          </button>
          <button class="btn audio-btn" id="stopBtn" title="إيقاف">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><rect x="7.5" y="7.5" width="9" height="9"/></svg>
          </button>
        </div>

        <div class="audio-current-info">
          <div class="audio-main-info">
            <span class="audio-riwaya-info">🎙️ رواية ${riwayaLabel} <span id="audioSrcLabel">(عبر النت)</span></span>
            <span id="currentSurahDisplay" class="audio-current-display"></span>
          </div>
          <div id="currentAyaRange" class="audio-aya-range"></div>
          <div id="memDisplay" class="audio-mem-display" style="display: none;"></div>
        </div>

       <div class="audio-offline-row">
          <button type="button" class="audio-sleep-pill" id="sleepBtn">
         🕐 
            <span id="sleepBtnLabel">إيقاف تلقائي</span>
          </button>
          <button type="button" class="audio-sleep-pill" id="offlineBtn">
            <span id="offlineBtnLabel">⬇️ تحميل السورة</span>
          </button>
          <button type="button" class="audio-sleep-pill" id="offlineManageBtn" aria-label="إدارة التحميلات">📥</button>
        </div>
    </div>`;
  }

  async showOverlay() {
    const om = window.overlayManager;
    if (!om) return;
    om.closeMenu();
    const overlay = om.lazyLoadOverlay("audio");
    if (!overlay?.element || !overlay?.content) return;

    await this.init();

    if (!overlay.contentGenerated) {
      overlay.content.innerHTML = this.renderAudioUI();
      overlay.contentGenerated = true;
    }

    this._cacheElements();
    this._populatePageSelect();
    this._populateSurahSelect();
    this._populateReciterSelect(this.currentRiwaya);

    if (!this.currentReciter) {
      const saved = window.quranApp.getPreference(
        `reciter_${this.currentRiwaya}`,
      );
      this._selectReciter(saved, false);
    } else {
      CustomSelect.set("reciterSelect", this.currentReciter.id);
    }

    this._setupOverlayEvents();
    om.showOverlay("audio");
    this._hideMiniBar(false);
    this._syncOverlay();

    if (!this.isPlaying && !this.currentSurah) {
      this.setCurrentSurahFromPage();
    }
  }

  _showSleepPicker() {
    const box = window.Picker;
    if (!box) return;
    const opts = [
      { value: 0, label: "بدون إيقاف" },
      { value: 5, label: `5 دقيقة` },
      { value: 15, label: `15 دقيقة` },
      { value: 30, label: `30 دقيقة` },
      { value: 45, label: `45 دقيقة` },
      { value: 60, label: `60 دقيقة` },
      { value: "surah", label: "نهاية السورة" },
    ];
    const current = this._sleepChoice || 0;
    box.open("🕐 إيقاف تلقائي", opts, current, (value) => {
      this.setSleepTimer(value);
    });
  }

  // ---------- Récitateurs ----------

  _closeReciterDropdown() {
    document.getElementById("reciterSelectWrap")?.classList.remove("open");
  }

  _populateReciterSelect(riwaya) {
    const listContainer = document.getElementById("reciterSelectList");
    if (!listContainer) return;

    const reciters = RIWAYAT_CONFIG[riwaya]?.reciters || [];
    const pinnedIds = this.getPinnedReciters();
    const pinned = reciters.filter((r) => pinnedIds.includes(r.id));
    const normal = reciters.filter((r) => !pinnedIds.includes(r.id));
    const currentId = this.currentReciter?.id;

    listContainer.innerHTML = "";

    const addOptions = (reciterArray, groupName) => {
      if (groupName) {
        const groupDiv = document.createElement("div");
        groupDiv.className = "custom-select-group";
        groupDiv.textContent = groupName;
        listContainer.appendChild(groupDiv);
      }

      reciterArray.forEach((reciter) => {
        const isPinned = pinnedIds.includes(reciter.id);
        const isCurrent = reciter.id === currentId;

        const option = document.createElement("div");
        option.className = "custom-select-option reciter-option";
        option.dataset.value = reciter.id;
        if (isCurrent) option.classList.add("selected", "choice-current");

        const check = document.createElement("span");
        check.className = "choice-check";
        check.textContent = isCurrent ? "🟢" : "";
        option.appendChild(check);

        const nameSpan = document.createElement("span");
        nameSpan.className = "reciter-name";
        nameSpan.textContent = reciter.name;
        option.appendChild(nameSpan);

        const pinBtn = document.createElement("button");
        pinBtn.className = `pin-reciter-btn action-icon ${isPinned ? "pinned" : ""}`;
        pinBtn.textContent = isPinned ? "💫" : "📌";
        pinBtn.setAttribute("data-id", reciter.id);
        pinBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          this.togglePinReciter(reciter.id);
          this._populateReciterSelect(this.currentRiwaya);
        });
        option.appendChild(pinBtn);

        option.addEventListener("click", (e) => {
          if (e.target.closest(".pin-reciter-btn")) return;
          this._selectReciter(reciter.id);
          this._closeReciterDropdown();
        });

        listContainer.appendChild(option);
      });
    };

    addOptions(pinned, "🌟 المفضلون");
    addOptions(normal, "🎙️ جميع القراء");

    if (this.currentReciter) {
      CustomSelect.setValue(
        "reciterSelect",
        "reciterSelectList",
        this.currentReciter.id,
      );
    }
    this._updateReciterSelectButton();
  }

  async showReciterPicker() {
    await this.init();
    const overlay = window.overlayManager.lazyLoadOverlay("audio");
    if (!overlay?.content) return;
    if (!overlay.contentGenerated) {
      overlay.content.innerHTML = this.renderAudioUI();
      overlay.contentGenerated = true;
    }
    this._cacheElements();
    if (!this.currentReciter) {
      this._selectReciter(
        window.quranApp.getPreference(`reciter_${this.currentRiwaya}`),
        false,
      );
    }
    this._populateReciterSelect(this.currentRiwaya);
    window.Picker.fromList("reciterSelectList", "اختر القارئ");
  }

  _selectReciter(id, save = true) {
    setTimeout(() => AppUtils.emit(APP_EVENTS.audioPrefsChanged), 0);
    const reciters = RIWAYAT_CONFIG[this.currentRiwaya]?.reciters || [];
    if (!reciters.length) return;

    this._netRetry = 0;
    const found = (id && reciters.find((r) => r.id === id)) || reciters[0];
    this.currentReciter = found;
    CustomSelect.set("reciterSelect", found.id);
    if (save)
      window.quranApp.setPreference(`reciter_${this.currentRiwaya}`, found.id);
    this._updateReciterSelectButton();
    this._refreshDisplay();
    if (this.isPlaying) this._updateMediaNotification();
    if (this.isPlaying && !this.hasError) {
      this.audioElement.pause();
      this.play();
    }
    this._updateOfflineUI();
  }

  _reloadPreferences() {
    const saved = window.quranApp.getPreference(
      `reciter_${this.currentRiwaya}`,
    );
    if (saved) {
      const reciters = RIWAYAT_CONFIG[this.currentRiwaya]?.reciters || [];
      const found = reciters.find((r) => r.id === saved);
      if (found && this.currentReciter?.id !== saved)
        this._selectReciter(saved, false);
    }

    this._populateReciterSelect(this.currentRiwaya);

    const savedRate = this._loadRatePreference();
    if (this.playbackRate !== savedRate) this._applyRate(savedRate);

    const savedRepeat = this._loadRepeatPreference();
    if (this.repeatMode !== savedRepeat) {
      this.repeatMode = savedRepeat;
      this._updateRepeatBtn();
    }

    if (this.elements.overlay?.classList.contains("show")) this._syncOverlay();
  }

  _updateReciterSelectButton() {
    const btn = document.getElementById("reciterSelect");
    if (!btn || !this.currentReciter) return;
    const valSpan = btn.querySelector(".custom-select-val");
    if (!valSpan) return;
    const isPinned = this.isReciterPinned(this.currentReciter.id);
    valSpan.textContent = isPinned
      ? `💫 ${this.currentReciter.name}`
      : this.currentReciter.name;
  }

  getPinnedReciters() {
    const list = window.quranApp.getPreferenceJSON(
      `pinnedReciters_${this.currentRiwaya}`,
      [],
    );
    return Array.isArray(list) ? list : [];
  }

  savePinnedReciters(pinnedList) {
    window.quranApp.setPreferenceJSON(
      `pinnedReciters_${this.currentRiwaya}`,
      pinnedList,
    );
  }

  togglePinReciter(reciterId) {
    const pinned = this.getPinnedReciters();
    const index = pinned.indexOf(reciterId);
    if (index === -1) pinned.push(reciterId);
    else pinned.splice(index, 1);
    this.savePinnedReciters(pinned);
    this._populateReciterSelect(this.currentRiwaya);
    return index === -1;
  }

  isReciterPinned(reciterId) {
    return this.getPinnedReciters().includes(reciterId);
  }

  // ---------- Sourates ----------

  _populateSurahSelect() {
    CustomSelect.fill(
      "surahSelectAudio",
      CustomSelect.surahOptions((val) => this._setSurah(val, 1)),
    );
  }

  _setSurah(surahId, ayah = 1) {
    if (this._mem && !this._memInternal) this._memExit();
    const s = this._surah(surahId);
    if (!s) return;
    this.currentSurah = s.s_id;
    this.currentAyah = parseInt(ayah, 10) || 1;
    this.totalAyahs = s.verses_count;

    const page = this._getPageForAya(this.currentSurah, this.currentAyah);
    if (page) CustomSelect.set("pageSelectAudio", page);
    this._syncSurahAyaSelects();
    this._populateAyaSelect(surahId);
    CustomSelect.set("ayaSelectAudio", this.currentAyah);

    this._refreshDisplay();
    if (this.isPlaying) this._updateMediaNotification();
  }

  _populateAyaSelect(surahId) {
    if (!surahId || !this._surah(surahId)) {
      CustomSelect.fill("ayaSelectAudio", [
        { value: "", label: APP_TEXTS.pickAyah, onSelect: () => { } },
      ]);
      return;
    }
    CustomSelect.fill(
      "ayaSelectAudio",
      CustomSelect.ayahOptions(surahId, (val) => {
        this.currentAyah = parseInt(val, 10);
        this._updateCurrentDisplay();
      }),
    );
  }

  _populatePageSelect() {
    const options = CustomSelect.pageOptions((val) =>
      this._handlePageChange({ target: { value: val } }),
    );
    CustomSelect.fill(
      "pageSelectAudio",
      options.map((o) => ({
        ...o,
        label: `${APP_TEXTS.pageShort} ${o.value}`,
      })),
    );
  }

  _surah(id) {
    return window.quranCalculator?.getSurah(id) || null;
  }

  _getPageForAya(surah, ayah) {
    return this._getAyaRects(surah, ayah)?.[0]?.p ?? null;
  }

  // ---------- URL & Réseau ----------
  async _resolveSrc(surah, ayah) {
    const online = this._buildAyahUrl(surah, ayah);
    if (!online) return null;
    const local = await this.offline.getUrl(
      this.currentReciter.id,
      surah,
      ayah,
    );
    if (!local) return online;
    if (this._blobUrl) URL.revokeObjectURL(this._blobUrl);
    this._blobUrl = local;
    return local;
  }

  _surahOfflineState() {
    const rec = this.currentReciter?.id;
    const s = this.currentSurah;
    const count = this._surah(s)?.verses_count;
    if (!rec || !s || !count) return null;
    const list = this.offline.surahList(s, count);
    return { rec, s, list, ...this.offline.status(rec, list) };
  }

  async _onOfflineClick() {
    const off = this.offline;
    if (off.job) {
      off.cancel();
      return;
    }
    const st = this._surahOfflineState();
    if (!st) return;

    if (st.have === st.total && st.manual === st.total) {
      if (await window.overlayManager.showConfirm("حذف تحميل هذه السورة؟"))
        off.removeSurah(st.rec, st.s);
      return;
    }
    if (st.missing.length && !navigator.onLine) {
      window.quranApp?.showToast("✈️ تحقق من الاتصال بالإنترنت");
      return;
    }
    const res = await off.download(st.rec, st.list, "manual");
    this.offline.toastResult(res);
  }

  _updateSourceLabel(url) {
    const el = document.getElementById("audioSrcLabel");
    if (el) el.textContent = url?.startsWith("blob:") ? "(على الجهاز)" : "(عبر النت)";
  }

  _updateOfflineUI() {
    if (!navigator.onLine) this._updateOnlineStatus();
    const label = document.getElementById("offlineBtnLabel");
    if (!label) return;
    const btn = document.getElementById("offlineBtn");
    const job = this.offline.job;
    btn?.classList.toggle("is-progress", !!job);
    if (job) {
      label.textContent = `⏸ ${job.done} / ${job.total}`;
      btn?.style.setProperty("--p", `${job.total ? Math.round((job.done / job.total) * 100) : 0}%`);
      return;
    }
    const st = this._surahOfflineState();
    if (!st || st.have === 0) label.textContent = "⬇️ تحميل السورة";
    else if (st.have < st.total)
      label.textContent = `⬇️ تكملة (${st.have} / ${st.total})`;
    else if (st.manual < st.total) label.textContent = "📌 تثبيت السورة";
    else label.textContent = "✅ محفوظة — حذف";
  }

  _buildAyahUrl(surah, ayah) {
    if (!this.currentReciter) return null;
    return `${APP_CFG.EVERYAYAH_BASE}${this.currentReciter.id}/${AppUtils.pad3(surah)}${AppUtils.pad3(ayah)}.mp3`;
  }

  async _checkOnline(url) {
    if (!navigator.onLine) return false;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    try {
      await fetch(url, {
        method: "HEAD",
        mode: "no-cors",
        cache: "no-store",
        signal: ctrl.signal,
      });
      return true;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  }

  // ---------- Lecture ----------

  async play() {
    if (this._isStarting) return;
    this._isStarting = true;
    this._clearKillTimers();

    if (this._mem) {
      this._clearMemTimer();
      this._mem.waiting = false;
    }
    if (!this.currentReciter || !this.currentSurah || !this.currentAyah) {
      this._isStarting = false;
      return;
    }

    this.audioElement = this.audioA;

    let url;
    try {
      url = await this._resolveSrc(this.currentSurah, this.currentAyah);
    } catch {
      url = this._buildAyahUrl(this.currentSurah, this.currentAyah);
    }
    if (!this._isStarting) return; // stop() appelé pendant l'attente
    if (!url) {
      this._isStarting = false;
      return;
    }
    this._updateSourceLabel(url);
    this.hasError = false;
    this._showStatus("", false);

    const needsBasmala =
      this.currentAyah === 1 &&
      this.currentSurah !== 1 &&
      this.currentSurah !== 9;
    const skipBasmala =
      (this.repeatMode === 1 || this._mem?.vDone > 0) && this.currentAyah === 1;

    if (needsBasmala && !skipBasmala) {
      this.audioElement.src = "./media/bismillah.mp3";
      this.audioElement.dataset.basmala = "true";
      this.audioElement.load();
      this._setRateOnElement(this.audioElement);
      this._ensureHighlight();

      if (this._boundListeners.audio.basmalaEnded) {
        this.audioElement.removeEventListener(
          "ended",
          this._boundListeners.audio.basmalaEnded,
        );
      }
      this._boundListeners.audio.basmalaEnded = () => {
        this.audioElement.dataset.basmala = "false";
        this.audioElement.removeEventListener(
          "ended",
          this._boundListeners.audio.ended,
        );
        this.audioElement.src = url;
        this.audioElement.load();
        this._setRateOnElement(this.audioElement);
        this.audioElement.play().catch(() => this._handlePlayError());
        this.audioElement.addEventListener(
          "ended",
          this._boundListeners.audio.ended,
        );
        this._ensureHighlight();
      };
      this.audioElement.addEventListener(
        "ended",
        this._boundListeners.audio.basmalaEnded,
        { once: true },
      );
      this.audioElement
        .play()
        .catch(() => this._showStatus("❌ تعذر التشغيل", true));
    } else {
      this.audioElement.dataset.basmala = "false";
      if (!navigator.onLine && !url.startsWith("blob:")) {
        this._showOfflineError();
        this._isStarting = false;
        return;
      }
      if (this.audioElement.src !== url) {
        this.audioElement.src = url;
        this.audioElement.load();
      }
      this._setRateOnElement(this.audioElement);
      this.audioElement.play().catch(() => this._handlePlayError());
      this._ensureHighlight();
    }

    this.isStopped = false;
    if (!this.miniBar?.classList.contains("hidden")) this._showMiniBar();
    else this._syncMiniBar();
    this._updateCurrentDisplay();
    this._preloadNextAyah();

    setTimeout(() => {
      this._isStarting = false;
    }, 500);
  }

  _playSingleAya(surah, ayah) {
    this._memExit();
    this._setSurah(surah, ayah);
    this._singleAyaMode = true;
    this._hideMiniBar(true);
    this.play();
  }

  async _handlePlayError() {
    this.hasError = true;
    const failedUrl =
      this.audioElement?.src ||
      this._buildAyahUrl(this.currentSurah, this.currentAyah) ||
      "";

    if (this._netRetry < 1 && navigator.onLine) {
      this._netRetry++;
      this._showStatus("⏳", false);
      setTimeout(() => {
        if (this.isStopped) return;
        this.audioElement.load();
        this.audioElement.play().catch(() => this._handlePlayError());
      }, 1500);
      return;
    }

    const online = await this._checkOnline(failedUrl);
    if (!online) {
      this._showOfflineError();
      this.stop();
      window.quranApp?.showToast("✈️ تحقق من الاتصال بالإنترنت");
      return;
    }

    const reciters = RIWAYAT_CONFIG[this.currentRiwaya]?.reciters || [];
    const idx = reciters.findIndex((r) => r.id === this.currentReciter?.id);
    if (idx !== -1 && idx < reciters.length - 1) {
      const nextReciter = reciters[idx + 1];
      this._selectReciter(nextReciter.id, false);
      this._showStatus(`⚠️ جاري التبديل إلى ${nextReciter.name}...`, true);
      this.play();
    } else {
      this.stop();
      this._showStatus("❌ تعذر تشغيل الملف، جرب قارئاً آخر", true);
    }
  }

  pause() {
    this._clearMemTimer();
    this.audioElement.pause();
  }

  stop() {
    this._memExit();
    this._clearSingleAya();
    this._singleSurah = 0;
    this.cancelSleepTimer();
    this.isPlaying = false;
    this.isStopped = true;
    this._netRetry = 0;
    this._isStarting = false;
    this.hasError = false;

    window.quranReader?.clearHighlight();
    this._showStatus("", false);
    this._hideMiniBar(false);
    this.setCurrentSurahFromPage();
    this._destroyMediaNotification();

    [this.audioA, this.audioB].forEach((a) => {
      try {
        a.pause();
        a.removeAttribute("src");
        a.load();
      } catch { }
    });
    if (this._blobUrl) {
      URL.revokeObjectURL(this._blobUrl);
      this._blobUrl = null;
    }
    if (navigator.mediaSession) {
      navigator.mediaSession.playbackState = "none";
      navigator.mediaSession.metadata = null;
    }
    this._updateUI();
    this._updateSleepPill();
  }

  togglePlay() {
    if (this.isPlaying) this.pause();
    else this.play();
  }

  _preloadNextAyah() {
    if (this._singleAyaMode || this.repeatMode === 1) return;
    if (this._mem && this._memNext()?.kind === "verse") return;
    if (!this.currentSurah || !this.currentAyah) return;

    let nextSurah = this.currentSurah;
    let nextAyah = this.currentAyah + 1;
    if (nextAyah > this.totalAyahs) {
      if (this.repeatMode === 2) nextAyah = 1;
      else if (this.currentSurah < 114) {
        if (!this._surah(this.currentSurah + 1)) return;
        nextSurah = this.currentSurah + 1;
        nextAyah = 1;
      } else return;
    }
    if (this.offline.has(this.currentReciter?.id, nextSurah, nextAyah)) return;
    const url = this._buildAyahUrl(nextSurah, nextAyah);
    if (url && this.audioB.src !== url) {
      this.audioB.src = url;
      this.audioB.preload = "auto";
      this.audioB.load();
    }
  }

  nextAyah(autoplay = this.isPlaying) {
    this._clearSingleAya();
    if (this._mem) return this._memSkip(1);
    if (!this.currentSurah) return;
    this._isTransitioning = true;
    const surah = this._surah(this.currentSurah);
    if (surah) this.totalAyahs = surah.verses_count;

    if (this.currentAyah < this.totalAyahs) {
      this.currentAyah++;
      if (autoplay) this.play();
      else this._afterNavigate();
    } else if (this.currentSurah < 114 && this._surah(this.currentSurah + 1)) {
      this._setSurah(this.currentSurah + 1, 1);
      if (autoplay) this.play();
      else this._afterNavigate();
    } else if (autoplay) {
      this._onEndOfSurah();
    } else {
      this._afterNavigate();
    }
  }

  prevAyah() {
    this._clearSingleAya();
    if (this._mem) return this._memSkip(-1);
    if (!this.currentSurah) return;
    this._isTransitioning = true;

    if (this.currentAyah > 1) {
      this.currentAyah--;
      CustomSelect.set("ayaSelectAudio", this.currentAyah);
      if (this.isPlaying) this.play();
      else this._afterNavigate();
    } else if (this.currentSurah > 1) {
      const prevSurahData = this._surah(this.currentSurah - 1);
      if (prevSurahData) {
        this._setSurah(this.currentSurah - 1, prevSurahData.verses_count);
        if (this.isPlaying) this.play();
        else this._afterNavigate();
      }
    }
  }

  nextSurah() {
    this._clearSingleAya();
    this._memExit();
    if (!this.currentSurah || this.currentSurah >= 114) return;
    this._setSurah(this.currentSurah + 1, 1);
    if (this.isPlaying) this.play();
    else if (!this.isStopped) this._afterNavigate();
  }

  prevSurah() {
    this._clearSingleAya();
    this._memExit();
    if (!this.currentSurah || this.currentSurah <= 1) return;
    this._setSurah(this.currentSurah - 1, 1);
    if (this.isPlaying) this.play();
    else if (!this.isStopped) this._afterNavigate();
  }

  _onEndOfSurah() {
    if (this._sleepSurahEnd || this._singleSurah === this.currentSurah) {
      this.stop();
      return;
    }
    if (this.repeatMode === 2) {
      this._setSurah(this.currentSurah, 1);
      this.play();
    } else if (this.currentSurah < 114) {
      this._setSurah(this.currentSurah + 1, 1);
      this.play();
    } else {
      this.stop();
    }
  }

  cycleRepeat() {
    this._clearSingleAya();
    if (this._mem) {
      window.quranApp?.showToast?.("غير متاح أثناء الحفظ");
      return;
    }
    this.repeatMode = (this.repeatMode + 1) % 3;
    this._updateRepeatBtn();
    window.quranApp.setPreference("repeat", this.repeatMode);
    const titles = ["بدون تكرار", "تكرار الآية", "تكرار السورة"];
    window.quranApp?.showToast?.(titles[this.repeatMode]);
  }

  _updateRepeatBtn() {
    const svgRepeat = SVG.repeat;
    const labels = [svgRepeat, `¹${svgRepeat}`, `²${svgRepeat}`];
    const titles = ["بدون تكرار", "تكرار الآية", "تكرار السورة"];
    [this.elements.repeatBtn, document.getElementById("miniBarRepeat")].forEach(
      (btn) => {
        if (!btn) return;
        btn.innerHTML = labels[this.repeatMode];
        btn.title = titles[this.repeatMode];
      },
    );
  }

  cycleSpeed() {
    this.currentSpeedIndex =
      (this.currentSpeedIndex + 1) % this.speedOptions.length;
    this._applyRate(this.speedOptions[this.currentSpeedIndex]);
  }

  _applyRate(rate) {
    const numRate = parseFloat(rate);
    if (isNaN(numRate)) return;
    this.playbackRate = numRate;
    for (const el of [this.audioElement, this.audioA, this.audioB])
      this._setRateOnElement(el);

    const label = numRate.toFixed(2) + "×";
    const speedBtn = document.getElementById("miniBarSpeed");
    if (speedBtn) speedBtn.textContent = label;
    if (this.elements.overlaySpeedBtn)
      this.elements.overlaySpeedBtn.textContent = label;

    const index = this.speedOptions.indexOf(numRate);
    if (index !== -1) this.currentSpeedIndex = index;
    window.quranApp.setPreference("rate", numRate);
  }

  // ---------- Mini-barre et bouton flottant ----------

  _buildMiniBar() {
    if (document.getElementById("audioMiniBar")) return;
    const bar = document.createElement("div");
    bar.id = "audioMiniBar";
    bar.className = "audio-mini-bar hidden";
    bar.innerHTML = `
      <div id="miniBarMemLine" class="mini-bar-mem-line" style="display:none;"></div>
      <div class="mini-bar-bottom">
        <button class="audio-btn" id="miniBarOptions" title="خيارات">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
        </button>
        <div class="mini-bar-controls">
          <button class="audio-btn speed-btn" id="miniBarSpeed" title="السرعة">1.0×</button>
          <button class="audio-btn" id="miniBarNextAyah" title="الآية التالية">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><polygon points="13 6 21 12 13 18"/><polygon points="3 6 11 12 3 18"/></svg>
          </button>
          <button class="audio-btn play-main-btn" id="miniBarPlayPause" title="تشغيل">${SVG.play}</button>
          <button class="audio-btn" id="miniBarPrevAyah" title="الآية السابقة">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><polygon points="11 6 3 12 11 18"/><polygon points="21 6 13 12 21 18"/></svg>
          </button>
          <button class="audio-btn" id="miniBarStop" title="إيقاف">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><rect x="8" y="8" width="10" height="10"/></svg>
          </button>
        </div>
        <button class="audio-btn" id="miniBarHide" title="إخفاء">
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
        </button>
      </div>`;
    document.body.appendChild(bar);
    this.miniBar = bar;
  }

  _updateFabIndicator() {
    this.fabBtn?.classList.toggle("playing", this.isPlaying);
  }

  _syncMiniBar() {
    this._updateMiniPlayBtn();
    this._updateRepeatBtn();
    const speedBtn = document.getElementById("miniBarSpeed");
    if (speedBtn) speedBtn.textContent = this.playbackRate.toFixed(2) + "×";
  }

  _buildFab() {
    if (document.getElementById("audioFab")) return;
    const fab = document.createElement("button");
    fab.id = "audioFab";
    fab.className = "audio-fab hidden";
    fab.innerHTML = '<span>🎧</span><span class="fab-indicator"></span>';
    fab.title = "فتح المشغل";
    fab.addEventListener("click", () => this._showMiniBar());
    document.body.appendChild(fab);
    this.fabBtn = fab;
  }

  _showMiniBar() {
    this.miniBar?.classList.remove("hidden");
    this.fabBtn?.classList.add("hidden");
    setTimeout(() => window.quranReader?._adjustFooterHeight?.(), 50);
  }

  _hideMiniBar(showFab = true) {
    this.miniBar?.classList.add("hidden");
    this.fabBtn?.classList.toggle("hidden", !showFab);
    requestAnimationFrame(() => window.quranReader?._adjustFooterHeight?.());
  }

  _updateMiniPlayBtn() {
    this._updatePlayButton(document.getElementById("miniBarPlayPause"));
  }

  _syncOverlay() {
    if (!document.getElementById("reciterSelectList")) return;
    if (this.currentReciter)
      CustomSelect.set("reciterSelect", this.currentReciter.id);
    if (this.currentSurah) {
      CustomSelect.set("surahSelectAudio", this.currentSurah);
      this._populateAyaSelect(this.currentSurah);
      if (this.currentAyah)
        CustomSelect.set("ayaSelectAudio", this.currentAyah);
    }
    const dur = this.audioElement?.duration || 0;
    const cur = this.audioElement?.currentTime || 0;
    if (this.elements.progressBar)
      this.elements.progressBar.value = dur ? (cur / dur) * 100 : 0;
    if (this.elements.currentTime)
      this.elements.currentTime.textContent = this._fmt(cur);
    if (this.elements.duration)
      this.elements.duration.textContent = this._fmt(dur);
    this._updateUI();
    this._updateCurrentDisplay();
    this._updateSleepPill();
    this._updateOfflineUI();
  }

  // ---------- Événements ----------

  _setupAudioEvents() {
    const onPlay = () => {
      if (this.isStopped && !this.audioElement.getAttribute("src")) return;
      this.isPlaying = true;
      this.isStopped = false;
      this._isTransitioning = false;
      this._netRetry = 0;

      if (this._sleepPending) {
        const m = this._sleepPending;
        this._sleepPending = 0;
        this._startSleepCountdown(m);
      }
      if (this.hasError) {
        this.hasError = false;
        this._showStatus(`✅ ${this.currentReciter?.name}`, false);
        setTimeout(() => this._showStatus("", false), 3000);
      }
      this._updateUI();
      if (this.audioElement.dataset.basmala !== "true")
        this._updateMediaNotification();
    };

    const onPause = () => {
      this.isPlaying = false;
      this._updateUI();
      if (
        this.audioElement.dataset.basmala !== "true" &&
        !this.audioElement.ended
      ) {
        this._updateMediaNotification();
      }
    };

    const onEnded = () => {
      if (this.audioElement.dataset.basmala === "true") return;
      if (this._isStarting) return;

      if (this._singleAyaMode) {
        this.stop();
        return;
      }

      if (
        this._mem &&
        !(this._sleepEndsAt && Date.now() >= this._sleepEndsAt)
      ) {
        this._memOnEnded();
        return;
      }
      if (this._sleepEndsAt && Date.now() >= this._sleepEndsAt) {
        this.stop();
        return;
      }

      this.isPlaying = false;
      this.audioElement.volume = 1;

      if (this.repeatMode === 1) {
        this.audioElement.currentTime = 0;
        this.audioElement.load();
        this.play();
        return;
      }
      if (this.currentAyah >= this.totalAyahs) {
        this._onEndOfSurah();
        return;
      }

      this.nextAyah(true);
    };

    const onTimeUpdate = () => {
      const cur = this.audioElement.currentTime;
      const dur = this.audioElement.duration || 0;
      if (this.elements.progressBar)
        this.elements.progressBar.value = dur ? (cur / dur) * 100 : 0;
      if (this.elements.currentTime)
        this.elements.currentTime.textContent = this._fmt(cur);
      if (this.elements.duration)
        this.elements.duration.textContent = this._fmt(dur);
    };

    const onError = (e) => {
      if (e.target !== this.audioElement || this._isStarting || this.isStopped)
        return;
      if (!navigator.onLine) {
        this._showOfflineError();
        this.stop();
        window.quranApp?.showToast("✈️ تحقق من الاتصال بالإنترنت");
        return;
      }
      this._handlePlayError();
    };

    for (const audio of [this.audioA, this.audioB]) {
      audio.addEventListener("play", onPlay);
      audio.addEventListener("pause", onPause);
      audio.addEventListener("ended", onEnded);
      audio.addEventListener("timeupdate", onTimeUpdate);
      audio.addEventListener("error", onError);
    }

    this._boundListeners.audio.ended = onEnded;
  }

  _setupOverlayEvents() {
    if (this._overlayEventsAttached) return;
    this._overlayEventsAttached = true;
    const e = this.elements;
    const P = window.Picker;

    e.overlaySpeedBtn?.addEventListener("click", () => this.cycleSpeed());
    P?.bindButton(e.reciterSelect, "reciterSelectList", "اختر القارئ");
    P?.bindButton(e.surahSelect, "surahSelectAudioList", APP_TEXTS.pickSurah);
    P?.bindButton(e.ayaSelect, "ayaSelectAudioList", APP_TEXTS.pickAyah);
    P?.bindButton(e.pageSelect, "pageSelectAudioList", APP_TEXTS.pickPage);
    e.playPauseBtn?.addEventListener("click", () => this.togglePlay());
    e.stopBtn?.addEventListener("click", () => this.stop());
    e.prevSurahBtn?.addEventListener("click", () => this.prevSurah());
    e.nextSurahBtn?.addEventListener("click", () => this.nextSurah());
    e.prevAyahBtn?.addEventListener("click", () => this.prevAyah());
    e.nextAyahBtn?.addEventListener("click", () => this.nextAyah());
    e.progressBar?.addEventListener("input", (ev) => this._onProgressInput(ev));
    e.repeatBtn?.addEventListener("click", () => this.cycleRepeat());
    e.sleepBtn?.addEventListener("click", () => this.openSleepPicker());
    document
      .getElementById("offlineBtn")
      ?.addEventListener("click", () => this._onOfflineClick());
    document
      .getElementById("offlineManageBtn")
      ?.addEventListener("click", () => window.offlineAudio.openManager());
  }

  _setupMiniBarEvents() {
    const on = (id, fn) =>
      document.getElementById(id)?.addEventListener("click", fn);
    on("miniBarPlayPause", () => this.togglePlay());
    on("miniBarStop", () => this.stop());
    on("miniBarPrevAyah", () => this.prevAyah());
    on("miniBarNextAyah", () => this.nextAyah());
    on("miniBarOptions", () => this.showOverlay());
    on("miniBarHide", () => this._hideMiniBar(true));
    on("miniBarSpeed", () => this.cycleSpeed());
    on("miniBarRepeat", () => this.cycleRepeat());
  }

  _handlePageChange(e) {
    const page = parseInt(e.target.value, 10);
    if (!page) return;
    const first = this._getFirstAyahOfPage(page);
    if (first) this._setSurah(first.surah, first.ayah);
  }

  _setupOnlineOffline() {
    window.addEventListener("online", () => this._updateOnlineStatus());
    window.addEventListener("offline", () => this._updateOnlineStatus());
    window.addEventListener(APP_EVENTS.pageChanged, (e) => {
      if (this.isStopped && !this._autoNavigate && e.detail?.page)
        this.setCurrentSurahFromPage(true);
    });
    this._updateOnlineStatus();
  }

  _updateOnlineStatus() {
    const isOnline = this._canPlay();
    const {
      playPauseBtn: playBtn,
      stopBtn,
      reciterSelect,
      surahSelect,
    } = this.elements;

    if (!isOnline) {
      if (playBtn) playBtn.disabled = true;
      if (stopBtn) stopBtn.disabled = true;
      this._showStatus("❌ لا يوجد اتصال بالإنترنت", true);
    } else {
      const ready = !!(this.currentReciter && this.currentSurah);
      if (playBtn) playBtn.disabled = !ready;
      if (stopBtn) stopBtn.disabled = !ready;
      if (reciterSelect) reciterSelect.disabled = false;
      if (surahSelect) surahSelect.disabled = false;
      if (!this.isPlaying) this._showStatus("", false);
    }

    this._updatePlayButton(playBtn);
    const miniPlay = document.getElementById("miniBarPlayPause");
    const miniStop = document.getElementById("miniBarStop");
    if (miniPlay) {
      miniPlay.disabled = !isOnline;
      miniPlay.innerHTML = !isOnline
        ? SPINNER_HTML
        : this.isPlaying
          ? SVG.pause
          : SVG.play;
    }
    if (miniStop) miniStop.disabled = !isOnline;
    this._updateFabIndicator();
  }

  setCurrentSurahFromPage(keepIfOnPage = false) {
    if (this._mem) return;
    const page =
      window.quranApp?.getCurrentPage() || window.quranReader?.currentPage || 1;
    if (
      keepIfOnPage &&
      this.currentSurah &&
      this._getPageForAya(this.currentSurah, this.currentAyah) === page
    )
      return;
    const first = this._getFirstAyahOfPage(page);
    if (first) {
      this._setSurah(first.surah, first.ayah);
      return;
    }
    if (!this.ayaCoordsLoaded || !this.currentSurah) {
      const sura = window.quranCalculator?.getFirstSurahForPage(page);
      this._setSurah(sura?.s_id || 1, 1);
    }
  }

  _updatePlayButton(btn) {
    if (!btn) return;
    if (!this._canPlay()) {
      btn.innerHTML = SPINNER_HTML;
      btn.disabled = true;
      btn.classList.remove("playing");
    } else {
      btn.innerHTML = this.isPlaying ? SVG.pause : SVG.play;
      btn.disabled = !(this.currentReciter && this.currentSurah);
      btn.classList.toggle("playing", this.isPlaying || this._isTransitioning);
    }
  }

  // ---------- Affichage ----------

  _updateUI() {
    const ready = !!(this.currentReciter && this.currentSurah);
    if (this.elements.stopBtn) this.elements.stopBtn.disabled = !ready;
    for (const k of ["prevSurahBtn", "nextSurahBtn", "repeatBtn"]) {
      if (this.elements[k]) this.elements[k].disabled = false;
    }
    this._updateMiniPlayBtn();
    this._updateRepeatBtn();
    this._updatePlayButton(this.elements.playPauseBtn);
    this._updateFabIndicator();
  }

  _updateCurrentDisplay() {
    const surah = this._surah(this.currentSurah);
    const memDisplay = document.getElementById("memDisplay");
    const rangeDisplay = document.getElementById("currentAyaRange");

    if (this.elements.currentDisplay && surah) {
      this.elements.currentDisplay.textContent = `${surah.name} : آية ${this.currentAyah} / ${this.totalAyahs}`;
    }

    if (rangeDisplay) {
      if (this._mem?.from && this._mem?.to) {
        rangeDisplay.innerHTML = ` 🧠 <span dir="ltr" class="aya-range-ref">${this._mem.from.a}:${this._mem.from.s}</span> &larr; <span dir="ltr" class="aya-range-ref">${this._mem.to.a}:${this._mem.to.s}</span>`;
        rangeDisplay.style.display = "flex";
      } else {
        rangeDisplay.style.display = "none";
      }
    }

    if (memDisplay) {
      if (this._mem) {
        memDisplay.innerHTML = this._memShort().trim();
        memDisplay.style.display = "flex";
      } else {
        memDisplay.style.display = "none";
      }
    }

    const barMemLine = document.getElementById("miniBarMemLine");
    if (barMemLine) {
      if (this._mem) {
        barMemLine.innerHTML = `تكرار الآية ${(this._mem.vDone || 0) + 1} من ${this._mem.perVerse} &nbsp;|&nbsp; المقطع ${(this._mem.pDone || 0) + 1} من ${this._mem.passes}`;
        barMemLine.style.display = "block";
      } else {
        barMemLine.style.display = "none";
      }
    }

    if (this.currentSurah) {
      const page = this._getPageForAya(this.currentSurah, this.currentAyah);
      requestAnimationFrame(() => {
        this._syncSurahAyaSelects();
        if (page) CustomSelect.set("pageSelectAudio", page);
      });
    }
    this._syncMiniBar();
    this._updateOfflineUI();
  }

  _showStatus(msg, isError) {
    if (this.elements.status) {
      this.elements.status.textContent = msg;
      this.elements.status.classList.toggle("error", !!isError);
    }
    const overlayVisible = this.elements.overlay?.classList.contains("show");
    if (isError && msg && !overlayVisible && window.quranApp?.showToast) {
      window.quranApp.showToast(msg);
    }
  }

  _fmt(s) {
    if (!isFinite(s) || s < 0) s = 0;
    return `${Math.floor(s / 60)}:${AppUtils.pad2(Math.floor(s % 60))}`;
  }
}

window.quranAudioPlayer = new QuranAudioPlayer();
window.quranAudioPlayer._loadAyaCoords();
