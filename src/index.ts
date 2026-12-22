import { Hono, type Context } from "hono";

type Env = {
  DATA_BUCKET: R2Bucket;
  ASSETS: Fetcher;
  LANG?: Fetcher;
};

interface LangStats {
  total: number;
  counts: { en: number; ja: number; fr: number; de: number };
}

// Fallback used only if the language worker's stats.json cannot be read.
// Keep in sync with twdataradar-lang public/lang/meta/stats.json.
const LANG_STATS_FALLBACK: LangStats = {
  total: 37930,
  counts: { en: 10067, ja: 9309, fr: 10505, de: 8049 },
};

async function readLangStats(lang: Fetcher | undefined): Promise<LangStats> {
  if (!lang) return LANG_STATS_FALLBACK;
  try {
    const res = await lang.fetch("https://twdataradar.com/lang/meta/stats.json");
    if (!res.ok) return LANG_STATS_FALLBACK;
    const data = (await res.json()) as Partial<LangStats>;
    const counts = data.counts;
    if (
      typeof data.total !== "number" ||
      !counts ||
      typeof counts.en !== "number" ||
      typeof counts.ja !== "number" ||
      typeof counts.fr !== "number" ||
      typeof counts.de !== "number"
    ) {
      return LANG_STATS_FALLBACK;
    }
    return { total: data.total, counts };
  } catch {
    return LANG_STATS_FALLBACK;
  }
}

interface MetaStats {
  tradeActiveCount?: number;
  giveActiveCount?: number;
  ticketActiveCount?: number;
  ticketProductCount?: number;
  lastMarketSync?: string;
  lastMarketSyncLabel?: string;
  lastTicketSync?: string;
  lastTicketSyncLabel?: string;
  updatedAt?: string;
}

const ASSET_VER = "20261221c";
const CACHE_TTL_SECONDS = 300;

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function readMetaStats(bucket: R2Bucket): Promise<MetaStats | null> {
  try {
    const obj = await bucket.get("v1/ptt/meta/stats.json");
    if (!obj) return null;
    return (await obj.json()) as MetaStats;
  } catch {
    return null;
  }
}

function renderPortalHomeHtml(stats: MetaStats | null, lang: LangStats): string {
  const fmt = (n: number) => n.toLocaleString("en-US");
  const tradeActive = stats?.tradeActiveCount;
  const giveActive = stats?.giveActiveCount;
  const ticketActive = stats?.ticketActiveCount;
  const hasStats =
    typeof tradeActive === "number" ||
    typeof giveActive === "number" ||
    typeof ticketActive === "number";
  const hasBreakdown =
    typeof tradeActive === "number" &&
    typeof giveActive === "number" &&
    typeof ticketActive === "number";

  const totalLive =
    (tradeActive ?? 0) + (giveActive ?? 0) + (ticketActive ?? 0);

  const pttKpiValue = hasStats ? totalLive.toLocaleString("en-US") : "36";
  const pttKpiUnit = hasStats ? "筆" : "看板";
  const pttKpiSub =
    hasStats && hasBreakdown
      ? `架上即時監測<span class="kpi-sep">·</span>票券 <strong>${ticketActive.toLocaleString("en-US")}</strong><span class="kpi-sep">/</span>二手 <strong>${tradeActive.toLocaleString("en-US")}</strong><span class="kpi-sep">/</span>贈送 <strong>${giveActive.toLocaleString("en-US")}</strong>`
      : "e-coupon + 7 縣市 35 地方板即時監測";

  const syncLabel = stats?.lastTicketSyncLabel || stats?.lastMarketSyncLabel;
  const statusText = syncLabel
    ? `系統正常 · ${escapeHtml(syncLabel)}`
    : "系統正常 · 自動同步";

  return `<!DOCTYPE html>
<html lang="zh-Hant" data-theme="light">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>台灣資料雷達｜台灣實用資料與工具平台｜TW Data Radar</title>
  <meta name="description" content="整合台灣公開資訊與實用線上工具。提供 PTT 票券行情與地方板買賣贈送聚合、語言學習核心字表等免費工具，專注結構化整理與高效率檢索體驗。" />
  <meta name="theme-color" content="#0f766e" />
  <link rel="icon" type="image/svg+xml" href="/shared/favicon.svg" />
  <link rel="canonical" href="https://twdataradar.com/" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="zh_TW" />
  <meta property="og:site_name" content="TW Data Radar" />
  <meta property="og:title" content="台灣資料雷達｜台灣實用資料與工具平台｜TW Data Radar" />
  <meta property="og:description" content="整合台灣公開資訊與實用線上工具。提供 PTT 票券行情與地方板買賣贈送聚合、語言學習核心字表等免費工具，專注結構化整理與高效率檢索體驗。" />
  <meta property="og:url" content="https://twdataradar.com/" />
  <meta property="og:image" content="https://twdataradar.com/og-cover.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="台灣資料雷達｜台灣實用資料與工具平台｜TW Data Radar" />
  <meta name="twitter:description" content="整合台灣公開資訊與實用線上工具。提供 PTT 票券行情與地方板買賣贈送聚合、語言學習核心字表等免費工具，專注結構化整理與高效率檢索體驗。" />
  <meta name="twitter:image" content="https://twdataradar.com/og-cover.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Noto+Sans+TC:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700&display=swap" rel="stylesheet" />
  <script>
    (function () {
      var keys = ["twdr_theme", "taipei_market_theme", "ecoupon_theme", "tsl12_theme_v1"];
      var saved = null;
      for (var i = 0; i < keys.length; i++) {
        try {
          var v = localStorage.getItem(keys[i]);
          if (v === "dark" || v === "light") { saved = v; break; }
        } catch (e) {}
      }
      var dark = saved
        ? saved === "dark"
        : (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
      document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
    })();
  </script>
  <link rel="stylesheet" href="/portal-home.css?v=${ASSET_VER}" />
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": "https://twdataradar.com/#organization",
        "name": "TW Data Radar 台灣資料雷達",
        "url": "https://twdataradar.com/",
        "email": "twdataradar@gmail.com"
      },
      {
        "@type": "WebSite",
        "name": "TW Data Radar 台灣資料雷達",
        "url": "https://twdataradar.com/",
        "inLanguage": "zh-Hant",
        "publisher": {
          "@id": "https://twdataradar.com/#organization"
        }
      }
    ]
  }
  </script>
  <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5030370458261229"
     crossorigin="anonymous"></script>
</head>
<body>
  <main class="container">
    <section class="hero reveal">
      <div class="top-meta">
        <a href="/" class="brand">
          <svg class="brand-logo" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9.5" opacity="0.28" />
            <circle cx="12" cy="12" r="5" opacity="0.55" />
            <line x1="12" y1="12" x2="18.7" y2="5.3" />
            <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
          </svg>
          <span>TW Data Radar</span>
        </a>

        <div class="top-actions">
          <span class="status-pill num">
            <span class="ping-wrap" aria-hidden="true">
              <span class="ping-ring"></span>
              <span class="ping-dot"></span>
            </span>
            <span id="sync-status">${statusText}</span>
          </span>
          <button id="open-cmdk" class="cmdk-trigger" type="button" aria-label="開啟快速跳轉">
            <span>快速跳轉</span>
            <span class="kbd mono">⌘K</span>
          </button>
          <button id="theme-toggle" class="icon-btn" type="button" aria-label="切換深淺色模式" title="切換深淺色模式">◐</button>
        </div>
      </div>

      <h1>台灣資料雷達</h1>
      <p class="hero-sub">公開資料整理與免費線上工具，全站免登入使用。</p>
    </section>

    <section class="reveal delay-1" aria-label="專區分類">
      <div class="section-head">
        <div class="section-label">已上線專區</div>
        <span class="section-label mono">02 CHANNELS</span>
      </div>

      <div class="grid-frame">
        <span class="crosshair ch-tl mono" aria-hidden="true">+</span>
        <span class="crosshair ch-tr mono" aria-hidden="true">+</span>
        <span class="crosshair ch-bl mono" aria-hidden="true">+</span>
        <span class="crosshair ch-br mono" aria-hidden="true">+</span>

        <div class="hub-grid">
          <article class="hub-card" data-channel="ptt">
            <div class="card-top-index mono">
              <span>01 / DATA AGGREGATOR</span>
              <span>36 BOARDS</span>
            </div>
            <div class="card-head">
              <span class="icon-box" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 12v.01" />
                  <path d="M16.24 7.76a6 6 0 0 1 0 8.49" />
                  <path d="M7.76 16.24a6 6 0 0 1 0-8.49" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                  <path d="M4.93 19.07a10 10 0 0 1 0-14.14" />
                </svg>
              </span>
              <h2 class="card-title">PTT 跨板資訊整合</h2>
            </div>

            <p class="card-desc">電子票券行情，以及全台 7 縣市 35 個地方板的二手買賣、以物易物與免費贈送。</p>

            <div class="kpi-block">
              <div class="kpi-row">
                <div class="kpi-main">
                  <span id="ptt-total" class="kpi-value num">${pttKpiValue}</span>
                  <span class="kpi-unit">${pttKpiUnit}</span>
                </div>
              </div>
              <div class="kpi-sub num">${pttKpiSub}</div>
            </div>

            <div class="card-foot">
              <div class="pill-group">
                <a class="pill" href="/ptt/ticket/">電子票券</a>
                <a class="pill" href="/ptt/trade/">二手買賣</a>
                <a class="pill" href="/ptt/give/">免費贈送</a>
              </div>
              <a class="enter-link" href="/ptt/">進入專區 <span class="diag-arrow" aria-hidden="true">↗</span></a>
            </div>
          </article>

          <article class="hub-card" data-channel="lang">
            <div class="card-top-index mono">
              <span>02 / VOCABULARY HUB</span>
              <span>4 LANGUAGES</span>
            </div>
            <div class="card-head">
              <span class="icon-box" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                  <path d="M8 7h6" />
                  <path d="M8 11h8" />
                </svg>
              </span>
              <h2 class="card-title">WordRadar 字彙雷達</h2>
            </div>

            <p class="card-desc">英、日、法、德核心檢定字表、閃卡快刷、語音發音與 Anki 匯出，進度存於本機。</p>

            <div class="kpi-block">
              <div class="kpi-row">
                <div class="kpi-main">
                  <span class="kpi-value num">${fmt(lang.total)}</span>
                  <span class="kpi-unit">字</span>
                </div>
                <span id="lang-mastered-badge" class="kpi-badge num hidden"></span>
              </div>
              <div class="kpi-sub num">
                核心去重詞彙<span class="kpi-sep">·</span>英 <strong>${fmt(lang.counts.en)}</strong><span class="kpi-sep">/</span>日 <strong>${fmt(lang.counts.ja)}</strong><span class="kpi-sep">/</span>法 <strong>${fmt(lang.counts.fr)}</strong><span class="kpi-sep">/</span>德 <strong>${fmt(lang.counts.de)}</strong>
              </div>
            </div>

            <div class="card-foot">
              <div class="pill-group">
                <a class="pill" href="/lang/en/">英文</a>
                <a class="pill" href="/lang/ja/jlpt/">日檢</a>
                <a class="pill" href="/lang/fr/">法文</a>
                <a class="pill" href="/lang/de/">德文</a>
              </div>
              <a class="enter-link" href="/lang/">進入專區 <span class="diag-arrow" aria-hidden="true">↗</span></a>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section class="site-intro reveal delay-2" aria-label="關於台灣資料雷達">
      <h2>什麼是台灣資料雷達？</h2>
      <p>台灣資料雷達（TW Data Radar）把分散在公開來源、難以快速檢索的台灣在地資訊，整理成免登入、可直接使用的免費線上工具。目前上線的 PTT 跨板資訊整合，彙整電子票券行情與 7 縣市地方板的二手買賣、以物易物與免費贈送資訊，方便用關鍵字與縣市快速篩選；WordRadar 字彙雷達則提供英、日、法、德核心檢定字表、閃卡與 Anki 匯出，協助考生依分級複習。</p>
      <p>本站重視資料來源透明與隱私：PTT 專區只做結構化摘要並遮蔽個人聯絡資訊，語言學習進度僅保存在你的瀏覽器本機。資料更新機制與限制可見<a href="/about/">關於本站</a>，資料處理方式可見<a href="/privacy/">隱私權政策</a>。</p>
    </section>

    <details class="drawer reveal delay-2">
      <summary>關於資料整理機制、更新頻率與隱私保護</summary>
      <div class="drawer-content">
        <div class="drawer-col">
          <h3>PTT 資訊整理機制</h3>
          <p>涵蓋 e-coupon 與 7 縣市 35 個地方板（共 36 看板），每 30–60 分鐘自動同步，並透過結構化拆單、MAD 離群值過濾與 21 天跨板去重提升檢索效率。</p>
        </div>
        <div class="drawer-col">
          <h3>語言字表與本機儲存</h3>
          <p>整合公開授權語料庫並去重分級，所有熟悉度、待複習清單與快捷鍵皆僅保存於瀏覽器 <code>localStorage</code>，支援匯出標準 Anki UTF-8 CSV 與 JSON。</p>
        </div>
        <div class="drawer-col">
          <h3>免登入與隱私優先</h3>
          <p>全站無須建立帳號即可使用。PTT 專區不搬運原文全文並自動遮蔽手機號碼與 LINE ID，不蒐集個人帳號資料。</p>
        </div>
      </div>
    </details>

    <footer class="reveal delay-3">
      <span>© 2026 TW Data Radar</span>
      <div class="footer-links">
        <a href="/about/">關於本站</a>
        <a href="/privacy/">隱私權政策</a>
        <a href="/sitemap.xml">Sitemap</a>
        <a href="mailto:twdataradar@gmail.com">twdataradar@gmail.com</a>
      </div>
    </footer>
  </main>

  <div id="cmdk-backdrop" class="cmdk-backdrop hidden" role="dialog" aria-modal="true" aria-label="快速跳轉面板">
    <div class="cmdk-dialog">
      <div class="cmdk-input-wrap">
        <span class="cmdk-search-icon" aria-hidden="true">⌕</span>
        <input id="cmdk-input" class="cmdk-input" type="text" placeholder="搜尋專區、語系或操作（如：多益、票券、深色）..." autocomplete="off" />
        <span class="kbd mono">ESC</span>
      </div>
      <div id="cmdk-list" class="cmdk-list" role="listbox"></div>
      <div class="cmdk-foot">
        <span>↑↓ 選擇 · Enter 前往</span>
        <span>TW Data Radar</span>
      </div>
    </div>
  </div>

  <script src="/portal-home.js?v=${ASSET_VER}" defer></script>
  <script src="/shared/analytics.js?v=${ASSET_VER}" defer></script>
</body>
</html>`;
}

async function respondWithEdgeCache(
  c: Context<{ Bindings: Env }>,
  produce: () => Promise<Response>
): Promise<Response> {
  const cacheStorage = caches as unknown as { default?: Cache };
  const cache = cacheStorage?.default;
  const keyUrl = new URL(c.req.url);
  keyUrl.searchParams.set("__v", ASSET_VER);
  const cacheKey = new Request(keyUrl.toString(), { method: "GET" });

  if (cache) {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
  }

  const res = await produce();
  if (cache && res.status === 200) {
    c.executionCtx.waitUntil(cache.put(cacheKey, res.clone()));
  }
  return res;
}

const app = new Hono<{ Bindings: Env }>();

app.get("/healthz", (c) => c.json({ ok: true, worker: "twdataradar-portal" }));

app.get("/about", (c) => c.redirect("/about/", 301));
app.get("/privacy", (c) => c.redirect("/privacy/", 301));

// Legacy URLs from the pre-restructure site. These were indexed by Google
// (see Search Console, Dec 2026) and must 301 to their modern equivalents
// instead of 404ing, so ranking signals consolidate on the new pages.
app.get("/p/jlpt-study-guide", (c) => c.redirect("/lang/ja/jlpt/", 301));
app.get("/p/ticket-*", (c) => c.redirect("/ptt/ticket/", 301));
app.get("/p/*", (c) => c.redirect("/", 301));
app.get("/ticket-price", (c) => c.redirect("/ptt/ticket/", 301));
app.get("/ticket-price/", (c) => c.redirect("/ptt/ticket/", 301));
app.get("/sitemap-ptt.xml", (c) => c.redirect("/ptt/sitemap.xml", 301));
app.get("/sitemap-ticket.xml", (c) => c.redirect("/ptt/ticket/sitemap.xml", 301));

app.get("/", (c) =>
  respondWithEdgeCache(c, async () => {
    const [stats, lang] = await Promise.all([
      readMetaStats(c.env.DATA_BUCKET),
      readLangStats(c.env.LANG),
    ]);
    const html = renderPortalHomeHtml(stats, lang);
    return new Response(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": `public, max-age=0, s-maxage=${CACHE_TTL_SECONDS}, stale-while-revalidate=600`,
      },
    });
  })
);

app.all("*", (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
