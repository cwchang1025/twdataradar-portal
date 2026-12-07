# TW Data Radar Portal (`twdataradar-portal`)

負責 `twdataradar.com` 主站入口（`/`）、`/about/`、`/robots.txt`、`/sitemap.xml` 與極簡跨站資源 `/shared/`（僅 Favicon 與追蹤碼）。

## 架構紀律

- **不放入跨主題共用 CSS 或 Header JS**：`/ptt/` 與未來 `/map/` 各主題擁有獨立視覺與程式，不透過 `/shared/` 互相綁定。
- **首頁 `/` 僅呈現已上線入口**：只放目前已正式運作的 `/ptt/` 工具入口卡片，不放未上線的功能佔位卡或空連結。
- **Phase 1B 預覽階段**：`wrangler.jsonc` 預設啟用 `workers_dev: true` 並註解正式網域，避免影響線上舊站。

## GitHub Secrets（與舊站相同）

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
