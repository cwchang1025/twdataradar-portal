(() => {
  "use strict";

  const STORAGE_KEYS = [
    "twdr_theme",
    "taipei_market_theme",
    "ecoupon_theme",
    "tsl12_theme_v1",
  ];

  function getSavedTheme() {
    for (const key of STORAGE_KEYS) {
      try {
        const val = localStorage.getItem(key);
        if (val === "dark" || val === "light") return val;
      } catch (_) {}
    }
    try {
      if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
        return "dark";
      }
    } catch (_) {}
    return "light";
  }

  function saveTheme(theme) {
    for (const key of STORAGE_KEYS) {
      try {
        localStorage.setItem(key, theme);
      } catch (_) {}
    }
  }

  function syncToggleState(mode) {
    const btn = document.getElementById("theme-toggle");
    if (btn) {
      btn.setAttribute("aria-pressed", mode === "dark" ? "true" : "false");
    }
    const moon = document.getElementById("theme-icon-moon");
    const sun = document.getElementById("theme-icon-sun");
    if (moon) moon.classList.toggle("hidden", mode === "dark");
    if (sun) sun.classList.toggle("hidden", mode !== "dark");
  }

  function applyTheme(mode, persist) {
    const next = mode === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    if (persist) saveTheme(next);
    syncToggleState(next);
    return next;
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    return applyTheme(cur === "dark" ? "light" : "dark", true);
  }

  window.twdrToggleTheme = toggleTheme;

  function initThemeToggle() {
    const attr = document.documentElement.getAttribute("data-theme");
    const initial = attr === "dark" || attr === "light" ? attr : getSavedTheme();
    applyTheme(initial, false);

    const btn = document.getElementById("theme-toggle");
    if (btn && !btn.dataset.twdrThemeBound) {
      btn.dataset.twdrThemeBound = "1";
      btn.addEventListener("click", () => {
        toggleTheme();
      });
    }
  }

  window.addEventListener("storage", (e) => {
    if (!e.key || STORAGE_KEYS.indexOf(e.key) !== -1) {
      applyTheme(getSavedTheme(), false);
    }
  });

  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      applyTheme(getSavedTheme(), false);
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initThemeToggle);
  } else {
    initThemeToggle();
  }
})();
