import { Hono, type Context } from "hono";

type Env = {
  DATA_BUCKET: R2Bucket;
  ASSETS: Fetcher;
};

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

const ASSET_VER = "20261219c";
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

function renderPortalHomeHtml(stats: MetaStats | null): string {
  const tradeActive = stats?.tradeActiveCount;
  const giveActive = stats?.giveActiveCount;
  const ticketActive = stats?.ticketActiveCount;
  const hasStats =
    typeof tradeActive === "number" ||
    typeof giveActive === "number" ||
    typeof ticketActive === "number";

  const totalLive =
    (tradeActive ?? 0) + (giveActive ?? 0) + (ticketActive ?? 0);
  const pttCardPill = hasStats
    ? `架上 ${totalLive} 筆 · 36 看板`
    : "36 看板 · 定時同步";

  const telemetrySecondValue = hasStats ? `${totalLive} 筆` : "36 看板";
  const telemetrySecondSub = "e-coupon + 7 縣市 35 地方板";

  const statusText = stats?.lastTicketSyncLabel
    ? `系統正常 · ${escapeHtml(stats.lastTicketSyncLabel)}`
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
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Noto+Sans+TC:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <script>
    (function () {
      try {
        var saved = localStorage.getItem("twdr_theme") || localStorage.getItem("taipei_market_theme") || localStorage.getItem("ecoupon_theme");
        document.documentElement.setAttribute("data-theme", saved === "dark" ? "dark" : "light");
      } catch (e) {}
    })();
  </script>
  <link rel="stylesheet" href="/portal.css?v=${ASSET_VER}" />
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
  <header class="sr-topbar">
    <div class="sr-container sr-topbar-inner">
      <div class="sr-topbar-left">
        <a href="/" class="sr-brand">
          <span class="sr-brand-dot" aria-hidden="true"></span>
          <span>TW Data Radar</span>
        </a>
        <nav class="sr-nav" aria-label="主要導覽">
          <a href="/" class="sr-nav-link" aria-current="page">首頁</a>
          <a href="/ptt/" class="sr-nav-link">PTT 跨板資訊整合</a>
          <a href="/lang/" class="sr-nav-link">語言學習</a>
        </nav>
      </div>

      <div class="sr-topbar-right">
        <span class="sr-status-inline mono">
          <span class="sr-live-dot" aria-hidden="true"></span>
          <span>${statusText}</span>
        </span>
        <a href="/about/" class="sr-topbar-link">關於本站</a>
        <button type="button" id="theme-toggle" class="sr-icon-btn" title="切換淺色 / 深色模式" aria-label="切換淺色或深色模式">
          <svg id="theme-icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
          </svg>
          <svg id="theme-icon-sun" class="hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4"></circle>
            <line x1="12" y1="2" x2="12" y2="5"></line>
            <line x1="12" y1="19" x2="12" y2="22"></line>
            <line x1="4.93" y1="4.93" x2="7.05" y2="7.05"></line>
            <line x1="16.95" y1="16.95" x2="19.07" y2="19.07"></line>
            <line x1="2" y1="12" x2="5" y2="12"></line>
            <line x1="19" y1="12" x2="22" y2="12"></line>
            <line x1="4.93" y1="19.07" x2="7.05" y2="16.95"></line>
            <line x1="16.95" y1="7.05" x2="19.07" y2="4.93"></line>
          </svg>
        </button>
      </div>
    </div>
  </header>

  <section class="sr-hero-band" aria-label="網站簡介與平台指標">
    <div class="sr-container">
      <div class="sr-eyebrow">TW DATA RADAR · TAIWAN DATA &amp; PRACTICAL TOOLS</div>
      <h1 class="sr-hero-title">TW Data Radar｜台灣實用資料與線上工具平台</h1>
      <p class="sr-hero-sub">
        整合台灣分散的公開資料與高效率日常工具，目前提供 PTT 跨板資訊整合與語言學習字表專區，並持續擴充更多實用垂直頻道。
      </p>

      <div class="sr-telemetry-grid">
        <div class="sr-telemetry-cell">
          <span class="sr-telemetry-label">已上線專區</span>
          <strong class="sr-telemetry-value">2 大分類</strong>
          <span class="sr-telemetry-sub">PTT 跨板資訊整合 / 語言學習</span>
        </div>
        <div class="sr-telemetry-cell">
          <span class="sr-telemetry-label">PTT 即時監測</span>
          <strong class="sr-telemetry-value">${telemetrySecondValue}</strong>
          <span class="sr-telemetry-sub">${telemetrySecondSub}</span>
        </div>
        <div class="sr-telemetry-cell">
          <span class="sr-telemetry-label">語言學習字庫</span>
          <strong class="sr-telemetry-value">4,059 字</strong>
          <span class="sr-telemetry-sub">TSL + NGSL 1.2 核心字表</span>
        </div>
        <div class="sr-telemetry-cell">
          <span class="sr-telemetry-label">隱私與使用門檻</span>
          <strong class="sr-telemetry-value">免登入使用</strong>
          <span class="sr-telemetry-sub">個資遮蔽 · 學習進度存本機</span>
        </div>
      </div>
    </div>
  </section>

  <main>
    <section id="tools" class="sr-main-band" aria-label="專區分類入口">
      <div class="sr-container">
        <div class="sr-section-head">
          <h2 class="sr-section-title">選擇專區分類</h2>
          <span class="sr-section-meta mono">持續擴充更多實用工具</span>
        </div>

        <div class="sr-hub-grid is-two-col">
          <a href="/ptt/" class="sr-hub-card">
            <div>
              <div class="sr-hub-card-top">
                <span class="sr-route-badge">/ptt/</span>
                <span class="sr-live-pill">${pttCardPill}</span>
              </div>
              <h3>PTT 跨板資訊整合</h3>
              <p>整合 PTT e-coupon 電子票券行情與全台 7 縣市 35 個地方板二手買賣、以物易物及免費贈送清單，提供結構化拆單、MAD 離群值過濾與 21 天跨板去重。</p>
              <div class="sr-ticker-list">
                <div class="sr-ticker-row">
                  <span class="sr-ticker-name">收錄範圍</span>
                  <span class="sr-ticker-val is-accent">電子票券 / 免費贈送 / 二手換物</span>
                </div>
                <div class="sr-ticker-row">
                  <span class="sr-ticker-name">涵蓋看板</span>
                  <span class="sr-ticker-val">e-coupon + 7 縣市 35 地方板</span>
                </div>
                <div class="sr-ticker-row">
                  <span class="sr-ticker-name">更新頻率</span>
                  <span class="sr-ticker-val">每 30–60 分鐘自動同步</span>
                </div>
              </div>
            </div>
            <div class="sr-card-cta">
              <span>進入 PTT 跨板資訊整合</span>
              <span aria-hidden="true">→</span>
            </div>
          </a>

          <a href="/lang/" class="sr-hub-card">
            <div>
              <div class="sr-hub-card-top">
                <span class="sr-route-badge">/lang/</span>
                <span class="sr-live-pill">免費免登入 · 本機儲存</span>
              </div>
              <h3>語言學習工具專區</h3>
              <p>提供結構化核心單字整理與高效率自學工具，目前收錄英語檢定核心字表、閃卡快刷、語音發音與 Anki 匯出功能，未來將持續擴充日語等更多語種。</p>
              <div class="sr-ticker-list">
                <div class="sr-ticker-row">
                  <span class="sr-ticker-name">目前語種</span>
                  <span class="sr-ticker-val">英語（日語規劃中）</span>
                </div>
                <div class="sr-ticker-row">
                  <span class="sr-ticker-name">核心功能</span>
                  <span class="sr-ticker-val is-accent">總表檢索 / 閃卡快刷 / 發音</span>
                </div>
                <div class="sr-ticker-row">
                  <span class="sr-ticker-name">資料保存</span>
                  <span class="sr-ticker-val">瀏覽器本機 localStorage</span>
                </div>
              </div>
            </div>
            <div class="sr-card-cta">
              <span>進入語言學習專區</span>
              <span aria-hidden="true">→</span>
            </div>
          </a>
        </div>
      </div>
    </section>

    <section class="sr-editorial-band" aria-label="平台設計原則與隱私說明">
      <div class="sr-container">
        <h2 class="sr-section-title">平台設計原則與隱私保護</h2>
        <div class="sr-editorial-grid">
          <div class="sr-editorial-col">
            <h3>1. 垂直獨立的專注體驗</h3>
            <p>
              每個垂直領域皆擁有獨立的導覽與資訊架構，避免跨主題資訊互相干擾，讓您在查詢情報或學習單字時都能維持專注高效率。
            </p>
          </div>
          <div class="sr-editorial-col">
            <h3>2. 結構化整理與高效率檢索</h3>
            <p>
              無論是自動化排程解析公開看板與離群值過濾，或是整理開放語料庫與互動閃卡，核心目標皆是將分散資訊轉化為立即可用的工具。
            </p>
          </div>
          <div class="sr-editorial-col">
            <h3>3. 隱私優先與免登入原則</h3>
            <p>
              全站無須註冊即可使用。PTT 跨板資訊整合資料不搬運原文全文並自動遮蔽手機與 LINE ID；語言學習進度僅保存於您的裝置本機 <code>localStorage</code>。
            </p>
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="sr-footer">
    <div class="sr-container sr-footer-inner">
      <div class="sr-footer-left">
        <strong>© 2026 TW Data Radar</strong>
        <span aria-hidden="true">·</span>
        <span>台灣實用資料與工具平台，專注公開資訊整理與高效率免費線上工具。</span>
      </div>
      <div class="sr-footer-right">
        <a href="/ptt/">PTT 跨板資訊整合</a>
        <a href="/lang/">語言學習</a>
        <a href="/about/">關於本站</a>
        <a href="/privacy/">隱私權政策</a>
        <a href="/sitemap.xml">Sitemap</a>
        <a href="mailto:twdataradar@gmail.com">twdataradar@gmail.com</a>
      </div>
    </div>
  </footer>

  <script src="/portal-theme.js?v=${ASSET_VER}" defer></script>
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
app.get("/lang", (c) => c.redirect("/lang/", 301));
app.get("/lang/en/toeic", (c) => c.redirect("/lang/en/toeic/", 301));

app.get("/", (c) =>
  respondWithEdgeCache(c, async () => {
    const stats = await readMetaStats(c.env.DATA_BUCKET);
    const html = renderPortalHomeHtml(stats);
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
