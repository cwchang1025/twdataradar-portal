# TW Data Radar Portal (`twdataradar-portal`)

負責 [TW Data Radar](https://twdataradar.com/) 主站入口（`/`）、[關於本站](/about/)、`/robots.txt`、`/sitemap.xml` 與極簡跨站資源 `/shared/`（僅 Favicon 與追蹤碼）。

## 線上入口
- **主站首頁**：[https://twdataradar.com/](https://twdataradar.com/)
- **關於本站**：[https://twdataradar.com/about/](https://twdataradar.com/about/)
- **Sitemap**：[https://twdataradar.com/sitemap.xml](https://twdataradar.com/sitemap.xml)

## 架構紀律
- **不放入跨主題共用 CSS 或 Header JS**：`/ptt/` 與未來 `/map/` 各主題擁有獨立視覺與程式，不透過 `/shared/` 互相綁定。
- **首頁 `/` 僅呈現已上線入口**：只放目前已正式運作的 `/ptt/` 工具入口卡片，不放未上線的功能佔位卡或空連結。

## GitHub Secrets
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`
