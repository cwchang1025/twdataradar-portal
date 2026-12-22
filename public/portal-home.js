(() => {
  "use strict";

  const STORAGE_KEYS = ["twdr_theme", "taipei_market_theme", "ecoupon_theme", "tsl12_theme_v1"];
  const LANG_CONFIGS = [
    { key: "tsl12_status_v1", max: 10067 },
    { key: "jlpt_status_v1", max: 7811 },
    { key: "fr3000_status_v1", max: 3000 },
    { key: "de_cefr_status_v1", max: 8049 },
  ];

  // 1. 深淺色模式初始化與切換（優先讀取 twdr_theme，切換時同步寫回全站相容 key）
  const root = document.documentElement;

  function getSavedTheme() {
    for (const key of STORAGE_KEYS) {
      try {
        const val = localStorage.getItem(key);
        if (val === "dark" || val === "light") return val;
      } catch (_) {}
    }
    return null;
  }

  function applyTheme(mode, persist) {
    root.setAttribute("data-theme", mode);
    if (!persist) return;
    for (const key of STORAGE_KEYS) {
      try {
        localStorage.setItem(key, mode);
      } catch (_) {}
    }
  }

  const savedTheme = getSavedTheme();
  const prefersDark =
    window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const currentTheme = root.getAttribute("data-theme");
  if (savedTheme) {
    applyTheme(savedTheme, false);
  } else if (currentTheme !== "dark" && currentTheme !== "light") {
    applyTheme(prefersDark ? "dark" : "light", false);
  }

  function toggleTheme() {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next, true);
  }

  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", toggleTheme);
  }

  window.addEventListener("storage", (e) => {
    if (!e.key || STORAGE_KEYS.indexOf(e.key) !== -1) {
      const next = getSavedTheme();
      if (next) applyTheme(next, false);
      else if (window.matchMedia) {
        applyTheme(window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light", false);
      }
    }
  });

  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      const next = getSavedTheme();
      if (next) applyTheme(next, false);
      else if (window.matchMedia) {
        applyTheme(window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light", false);
      }
    }
  });

  // 2. 唯讀四語系本機熟練字數（若 > 0 則顯示低調膠囊）
  (function initLangProgressBadge() {
    const badge = document.getElementById("lang-mastered-badge");
    if (!badge) return;

    let totalMastered = 0;
    for (const cfg of LANG_CONFIGS) {
      try {
        const raw = localStorage.getItem(cfg.key);
        if (!raw) continue;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) continue;
        let count = 0;
        const values = Object.values(parsed);
        for (let i = 0; i < values.length; i++) {
          if (values[i] === 2) count++;
        }
        totalMastered += count > cfg.max ? cfg.max : count;
      } catch (_) {}
    }

    if (totalMastered > 0) {
      badge.textContent = `本機已熟練 ${totalMastered.toLocaleString("en-US")} 字`;
      badge.classList.remove("hidden");
    }
  })();

  // 3. 卡片滑鼠追蹤微光（Spotlight Glow）
  document.querySelectorAll(".hub-card").forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    });
  });

  // 4. ⌘K / Ctrl+K 指令面板（Command Palette）
  const backdrop = document.getElementById("cmdk-backdrop");
  const input = document.getElementById("cmdk-input");
  const listEl = document.getElementById("cmdk-list");
  const openBtn = document.getElementById("open-cmdk");

  if (!backdrop || !input || !listEl) return;

  const commands = [
    { label: "PTT 電子票券行情", group: "PTT", url: "/ptt/ticket/", kw: "ptt ticket ecoupon e-coupon 票券 餐券" },
    { label: "PTT 二手買賣與換物", group: "PTT", url: "/ptt/trade/", kw: "ptt trade 二手 買賣 換物" },
    { label: "PTT 免費贈送清單", group: "PTT", url: "/ptt/give/", kw: "ptt give 贈送 免費" },
    { label: "PTT 跨板資訊總覽", group: "PTT", url: "/ptt/", kw: "ptt 總覽 看板 跨板" },
    { label: "WordRadar 字彙雷達", group: "語言", url: "/lang/", kw: "lang 語言 字表 總覽 wordradar 字彙雷達" },
    { label: "英文核心總字表（多益 / CEFR）", group: "語言", url: "/lang/en/", kw: "en english toeic cefr 多益 英文" },
    { label: "日檢 JLPT N5–N1 字表", group: "語言", url: "/lang/ja/jlpt/", kw: "ja jlpt 日文 日檢 n5 n1" },
    { label: "法文核心字表（L1–L4）", group: "語言", url: "/lang/fr/", kw: "fr french 法文" },
    { label: "德文核心字表（A1–C2）", group: "語言", url: "/lang/de/", kw: "de german 德文" },
    { label: "切換深色／淺色模式", group: "操作", action: toggleTheme, kw: "theme dark light 深色 淺色 主題" },
  ];

  let activeIdx = 0;
  let filtered = commands.slice();
  let lastFocused = null;

  function renderCmdk() {
    while (listEl.firstChild) listEl.removeChild(listEl.firstChild);

    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "cmdk-item is-empty";
      empty.textContent = "找不到符合的項目";
      listEl.appendChild(empty);
      return;
    }

    filtered.forEach((cmd, idx) => {
      const item = document.createElement("div");
      item.className = "cmdk-item";
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", idx === activeIdx ? "true" : "false");

      const labelEl = document.createElement("span");
      labelEl.textContent = cmd.label;

      const groupEl = document.createElement("span");
      groupEl.className = "cmdk-item-group";
      groupEl.textContent = cmd.group;

      item.appendChild(labelEl);
      item.appendChild(groupEl);
      item.addEventListener("click", () => runCmd(cmd));
      listEl.appendChild(item);

      if (idx === activeIdx) {
        item.scrollIntoView({ block: "nearest" });
      }
    });
  }

  function openCmdk() {
    lastFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    backdrop.classList.remove("hidden");
    input.value = "";
    filtered = commands.slice();
    activeIdx = 0;
    renderCmdk();
    input.focus();
  }

  function closeCmdk(restoreFocus) {
    backdrop.classList.add("hidden");
    if (restoreFocus && lastFocused) {
      lastFocused.focus();
    }
    lastFocused = null;
  }

  function runCmd(cmd) {
    closeCmdk(false);
    if (cmd.action) {
      cmd.action();
    } else if (cmd.url) {
      window.location.href = cmd.url;
    }
  }

  if (openBtn) {
    openBtn.addEventListener("click", openCmdk);
  }

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeCmdk(true);
  });

  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase();
    filtered = commands.filter((c) => `${c.label} ${c.kw}`.toLowerCase().includes(q));
    activeIdx = 0;
    renderCmdk();
  });

  window.addEventListener("keydown", (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (backdrop.classList.contains("hidden")) {
        openCmdk();
      } else {
        closeCmdk(true);
      }
      return;
    }

    if (backdrop.classList.contains("hidden")) return;

    if (e.key === "Escape") {
      e.preventDefault();
      closeCmdk(true);
    } else if (e.key === "ArrowDown" && filtered.length) {
      e.preventDefault();
      activeIdx = (activeIdx + 1) % filtered.length;
      renderCmdk();
    } else if (e.key === "ArrowUp" && filtered.length) {
      e.preventDefault();
      activeIdx = (activeIdx - 1 + filtered.length) % filtered.length;
      renderCmdk();
    } else if (e.key === "Enter" && filtered[activeIdx]) {
      e.preventDefault();
      runCmd(filtered[activeIdx]);
    }
  });
})();
