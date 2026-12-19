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

const ASSET_VER = "20261219a";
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
  const ticketPill =
    typeof ticketActive === "number" ? `目前 ${ticketActive} 筆販售中` : "30 分鐘同步";
  const tradePill =
    typeof tradeActive === "number" ? `架上 ${tradeActive} 件 · 7 縣市 35 板` : "7 縣市 35 板";
  const givePill =
    typeof giveActive === "number" ? `目前 ${giveActive} 件免費索取` : "免費索取";

  const telemetrySecondTitle = hasStats ? "即時上架物件數" : "標準票券專頁";
  const telemetrySecondValue = hasStats ? `${totalLive} 筆` : "26 項";
  const telemetrySecondSub = hasStats
    ? `票券 ${ticketActive ?? 0} · 二手 ${tradeActive ?? 0} · 贈送 ${giveActive ?? 0}`
    : "7 / 14 / 30 日價格趨勢與 MAD 均價";

  const statusText = stats?.lastTicketSyncLabel
    ? `系統正常 · ${escapeHtml(stats.lastTicketSyncLabel)}`
    : "系統正常 · 自動同步";

  return `<!DOCTYPE html>
<html lang="zh-Hant" data-theme="light">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>台灣資料雷達｜PTT 票券、二手與免費贈送｜TW Data Radar</title>
  <meta name="description" content="自動彙整台灣公開看板即時資訊。提供 PTT 電子票券行情、全台 7 縣市 35 個地方板二手買賣與免費贈送即時清單，免去跨板搜尋麻煩，一站快速查詢。" />
  <meta name="theme-color" content="#0f766e" />
  <link rel="icon" type="image/svg+xml" href="/shared/favicon.svg" />
  <link rel="canonical" href="https://twdataradar.com/" />
  <meta property="og:type" content="website" />
  <meta property="og:locale" content="zh_TW" />
  <meta property="og:site_name" content="TW Data Radar" />
  <meta property="og:title" content="台灣資料雷達｜PTT 票券、二手與免費贈送｜TW Data Radar" />
  <meta property="og:description" content="自動彙整台灣公開看板即時資訊。提供 PTT 電子票券行情、全台 7 縣市 35 個地方板二手買賣與免費贈送即時清單，免去跨板搜尋麻煩，一站快速查詢。" />
  <meta property="og:url" content="https://twdataradar.com/" />
  <meta property="og:image" content="https://twdataradar.com/og-cover.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="台灣資料雷達｜PTT 票券、二手與免費贈送｜TW Data Radar" />
  <meta name="twitter:description" content="自動彙整台灣公開看板即時資訊。提供 PTT 電子票券行情、全台 7 縣市 35 個地方板二手買賣與免費贈送即時清單，免去跨板搜尋麻煩，一站快速查詢。" />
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
        },
        "potentialAction": {
          "@type": "SearchAction",
          "target": "https://twdataradar.com/ptt/ticket/?q={search_term_string}",
          "query-input": "required name=search_term_string"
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
          <a href="/ptt/ticket/" class="sr-nav-link">電子票券</a>
          <a href="/ptt/give/" class="sr-nav-link">免費贈送</a>
          <a href="/ptt/trade/" class="sr-nav-link">二手交易</a>
          <a href="/lang/en/toeic/" class="sr-nav-link">多益字表</a>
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

  <section class="sr-hero-band" aria-label="網站簡介與監測指標">
    <div class="sr-container">
      <div class="sr-eyebrow">TW DATA RADAR · TAIWAN PUBLIC DATA AGGREGATOR</div>
      <h1 class="sr-hero-title">TW Data Radar｜台灣公開情報即時聚合與行情雷達</h1>
      <p class="sr-hero-sub">
        自動彙整 PTT 公開看板之電子票券行情、全台 7 縣市地方板二手買賣與免費贈送情報，提供即時篩選、跨板去重與歷史價格趨勢查詢。
      </p>

      <div class="sr-telemetry-grid">
        <div class="sr-telemetry-cell">
          <span class="sr-telemetry-label">監測看板數</span>
          <strong class="sr-telemetry-value">36 板</strong>
          <span class="sr-telemetry-sub">e-coupon + 7 縣市 35 地方板</span>
        </div>
        <div class="sr-telemetry-cell">
          <span class="sr-telemetry-label">${telemetrySecondTitle}</span>
          <strong class="sr-telemetry-value">${telemetrySecondValue}</strong>
          <span class="sr-telemetry-sub">${telemetrySecondSub}</span>
        </div>
        <div class="sr-telemetry-cell">
          <span class="sr-telemetry-label">資料更新頻率</span>
          <strong class="sr-telemetry-value">30–60 分</strong>
          <span class="sr-telemetry-sub">自動化排程同步最新貼文</span>
        </div>
        <div class="sr-telemetry-cell">
          <span class="sr-telemetry-label">隱私與去重</span>
          <strong class="sr-telemetry-value">100% 遮蔽</strong>
          <span class="sr-telemetry-sub">21 天跨板去重 · 隱藏手機與 LINE</span>
        </div>
      </div>
    </div>
  </section>

  <main>
    <section id="tools" class="sr-main-band" aria-label="核心情報工具">
      <div class="sr-container">
        <div class="sr-section-head">
          <h2 class="sr-section-title">探索即時情報工具</h2>
          <a href="/ptt/" class="sr-section-meta mono">PTT 聚合專區 (/ptt/) →</a>
        </div>

        <div class="sr-hub-grid">
          <a href="/ptt/ticket/" class="sr-hub-card">
            <div>
              <div class="sr-hub-card-top">
                <span class="sr-route-badge">/ptt/ticket/</span>
                <span class="sr-live-pill">${ticketPill}</span>
              </div>
              <h3>PTT 電子票券行情追蹤器</h3>
              <p>即時彙整 e-coupon 板電子票券與點數交易，支援單價、折數與全家 Fa 點匯率換算，內建 MAD 離群值過濾與 7/14/30 日走勢。</p>
              <div class="sr-ticker-list">
                <div class="sr-ticker-row">
                  <span class="sr-ticker-name">多單位計價</span>
                  <span class="sr-ticker-val is-accent">元 / 折數 / 1:XXX</span>
                </div>
                <div class="sr-ticker-row">
                  <span class="sr-ticker-name">歷史價格曲線</span>
                  <span class="sr-ticker-val">7 / 14 / 30 日</span>
                </div>
                <div class="sr-ticker-row">
                  <span class="sr-ticker-name">標準票券專頁</span>
                  <span class="sr-ticker-val">26 項即時行情</span>
                </div>
              </div>
            </div>
            <div class="sr-card-cta">
              <span>進入電子票券行情</span>
              <span aria-hidden="true">→</span>
            </div>
          </a>

          <a href="/ptt/trade/" class="sr-hub-card">
            <div>
              <div class="sr-hub-card-top">
                <span class="sr-route-badge">/ptt/trade/</span>
                <span class="sr-live-pill">${tradePill}</span>
              </div>
              <h3>PTT 地方板二手交易與換物</h3>
              <p>同步北北基桃、台中、台南與高雄共 35 個地方板之買賣、以物易物與置底集中串，支援捷運站、行政區複選與 21 天跨板去重。</p>
              <div class="sr-ticker-list">
                <div class="sr-ticker-row">
                  <span class="sr-ticker-name">北北基桃地方板</span>
                  <span class="sr-ticker-val">32 板整合</span>
                </div>
                <div class="sr-ticker-row">
                  <span class="sr-ticker-name">中南高大板</span>
                  <span class="sr-ticker-val">台中／台南／高雄</span>
                </div>
                <div class="sr-ticker-row">
                  <span class="sr-ticker-name">交易類型</span>
                  <span class="sr-ticker-val is-swap">二手出售 / 以物易物</span>
                </div>
              </div>
            </div>
            <div class="sr-card-cta">
              <span>瀏覽二手交易列表</span>
              <span aria-hidden="true">→</span>
            </div>
          </a>

          <a href="/ptt/give/" class="sr-hub-card">
            <div>
              <div class="sr-hub-card-top">
                <span class="sr-route-badge">/ptt/give/</span>
                <span class="sr-live-pill">${givePill}</span>
              </div>
              <h3>PTT 地方板免費贈送清單</h3>
              <p>集中彙整全台 7 縣市地方板免費贈送與惜物出清文章及置底推文，自動過濾已贈出與失效貼文，快速鎖定附近自取好物。</p>
              <div class="sr-ticker-list">
                <div class="sr-ticker-row">
                  <span class="sr-ticker-name">收錄來源</span>
                  <span class="sr-ticker-val">獨立文章 + 置底推文</span>
                </div>
                <div class="sr-ticker-row">
                  <span class="sr-ticker-name">面交定位</span>
                  <span class="sr-ticker-val">行政區 · 捷運站 · 地標</span>
                </div>
                <div class="sr-ticker-row">
                  <span class="sr-ticker-name">狀態追蹤</span>
                  <span class="sr-ticker-val is-accent">自動隱藏已贈出</span>
                </div>
              </div>
            </div>
            <div class="sr-card-cta">
              <span>查看免費贈送清單</span>
              <span aria-hidden="true">→</span>
            </div>
          </a>
        </div>

        <div class="sr-section-head" style="margin-top: 24px;">
          <h2 class="sr-section-title">語言學習工具</h2>
          <span class="sr-section-meta mono">英語 / 日語持續擴充 (/lang/)</span>
        </div>

        <div class="sr-hub-grid">
          <a href="/lang/en/toeic/" class="sr-hub-card">
            <div>
              <div class="sr-hub-card-top">
                <span class="sr-route-badge">/lang/en/toeic/</span>
                <span class="sr-live-pill">4,059 核心字 · 98.5% 覆蓋</span>
              </div>
              <h3>TSL + NGSL 1.2 多益核心字表雷達</h3>
              <p>整合 TSL 1.2（1,250 字）與 NGSL 1.2（2,809 字）零重疊詞目，支援總表檢索、閃卡快刷、英美澳發音、自訂快捷鍵與 Anki CSV 匯出。</p>
              <div class="sr-ticker-list">
                <div class="sr-ticker-row">
                  <span class="sr-ticker-name">收錄字表</span>
                  <span class="sr-ticker-val">TSL 1.2 + NGSL 1.2</span>
                </div>
                <div class="sr-ticker-row">
                  <span class="sr-ticker-name">學習模式</span>
                  <span class="sr-ticker-val is-accent">總表檢索 / 閃卡快刷</span>
                </div>
                <div class="sr-ticker-row">
                  <span class="sr-ticker-name">匯出整合</span>
                  <span class="sr-ticker-val">Anki UTF-8 CSV / JSON</span>
                </div>
              </div>
            </div>
            <div class="sr-card-cta">
              <span>進入多益核心字表</span>
              <span aria-hidden="true">→</span>
            </div>
          </a>
        </div>

        <div class="sr-quick-bar">
          <div class="sr-quick-left">
            <h3 class="sr-quick-title">熱門分類與區域快速入口</h3>
            <div class="sr-pill-row">
              <a class="sr-pill" href="/lang/en/toeic/">多益核心 4,059 字</a>
              <a class="sr-pill" href="/ptt/ticket/p/fm-milk-936.html">全家林鳳營鮮奶</a>
              <a class="sr-pill" href="/ptt/ticket/p/fm-points.html">全家 Fa 點匯率</a>
              <a class="sr-pill" href="/ptt/trade/taipei/">台北市二手交易</a>
              <a class="sr-pill" href="/ptt/trade/new-taipei/">新北市二手交易</a>
              <a class="sr-pill" href="/ptt/trade/taoyuan/">桃園市二手交易</a>
              <a class="sr-pill" href="/ptt/trade/taichung/">台中市二手交易</a>
              <a class="sr-pill" href="/ptt/trade/tainan/">台南市二手交易</a>
              <a class="sr-pill" href="/ptt/trade/kaohsiung/">高雄市二手交易</a>
              <a class="sr-pill" href="/ptt/trade/swap/">以物易物／換飲料</a>
              <a class="sr-pill" href="/ptt/trade/3c/">3C／影音二手</a>
              <a class="sr-pill" href="/ptt/give/">全台免費贈送</a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="sr-editorial-band" aria-label="資料更新機制與隱私說明">
      <div class="sr-container">
        <h2 class="sr-section-title">資料更新機制、去重邏輯與收錄範圍</h2>
        <div class="sr-editorial-grid">
          <div class="sr-editorial-col">
            <h3>1. 自動化排程與結構化解析</h3>
            <p>
              每 30 至 60 分鐘透過自動化排程抓取公開看板文章與置底推文，並透過結構化解析拆分「一文多賣」品項、多單位定價、效期與面交地點。
            </p>
          </div>
          <div class="sr-editorial-col">
            <h3>2. 行情去噪與 21 天跨板去重</h3>
            <p>
              票券行情採用 7 日滾動中位數與 MAD 演算法排除異常極端值與即期綁售；地方板物件採 21 天跨板合併去重，並標記橫跨多板之高頻賣家供過濾。
            </p>
          </div>
          <div class="sr-editorial-col">
            <h3>3. 個資保護與站內信導流</h3>
            <p>
              本站不搬運原始文章全文，並在匯出公開資料前自動遮蔽手機號碼、LINE ID 與帳號資訊；所有實際洽談一律透過原文直連返回 PTT 站內信。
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
        <span>台灣公開情報即時聚合站，僅提供資訊索引，不介入任何實際交易。</span>
      </div>
      <div class="sr-footer-right">
        <a href="/ptt/">PTT 總覽</a>
        <a href="/about/">關於本站</a>
        <a href="/ptt/ticket/privacy.html">隱私權政策</a>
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
