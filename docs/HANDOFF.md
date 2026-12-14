# 交接：帳號、服務與目前進度

> 給接手的人或 AI agent：先讀這份，再讀 [DEPLOY.md](DEPLOY.md)（完整部署步驟）。
> 這個 repo 是 **Public**：這裡只放名稱和連結，**密碼、API Key、Token 一律不要寫進來**（它們只在 Vercel 的 Environment Variables 和本機 `.env`）。
> 最後更新：2026-12-13

## 專案是什麼

- 工作室：**Jcphotovision**（J 大寫、**結尾沒有 s**）。美國佛州 Tallahassee 的人像攝影師；時區 America/New_York。
- 網站：作品集、服務與 Bronze／Silver／Golden 方案、線上預約（簽約＋付訂金）、詢問與報價、後台（/admin）。
- 目前是給攝影師看的 **免費 Demo**：Vercel Hobby、付款是模擬（`PAYMENT_PROVIDER=mock`）。正式收錢前要升級 Vercel Pro 並接 Stripe（見 DEPLOY.md 最後一節）。
- 公開聯絡資訊：jcphotovision02@gmail.com、+1 (850) 559-5972、Instagram [@jcphotovision](https://instagram.com/jcphotovision)。
- 技術：Next.js 16（App Router）、React 19、Tailwind v4、Prisma 6 + Postgres（Neon）、Resend（Email）、Vercel Blob（後台上傳的照片）。

## 帳號與連結

| 項目 | 位置 | 狀態 |
| --- | --- | --- |
| GitHub repo | <https://github.com/jcphotovision/jcphotovision>（組織 `jcphotovision`，分支 `main`） | ✅ 2026-12-13 從 `jimmg35/jasmine` 轉移過來，舊網址會自動轉址。**必須維持 Public**：Hobby 方案不能部署組織裡的 Private repo |
| Vercel 帳號（新） | 登入名稱 `jcphotovision02-2211`，Team `jcphotovision`（Hobby） | ✅ 使用中 |
| Vercel 專案（新） | `jcphotovision` — <https://vercel.com/jcphotovision/jcphotovision> | ✅ 已建立；本機已 `vercel link`（`.vercel/` 不進 git） |
| 新網址 | <https://jcphotovision.vercel.app>（預計） | ⏳ 第一次部署（commit `31021f7`）失敗：缺 `ADMIN_PASSWORD`，見下方清單 |
| Vercel 帳號（舊） | 專案 `jcphotovisions`，<https://jcphotovisions.vercel.app> | ⚠️ 2026-12-13 檢查時已回傳 **404**（舊專案看來已關閉）→ **正式站目前離線，直到新專案部署完成**。它最後部署的是 commit `d28d5c6`，舊的 Neon 資料庫應該也跟著消失了 |
| 網域 | `jcphotovision.com`（2026-12-13 查詢：可購買，Vercel $11.90／年） | ⏸️ 擁有者決定**先不買**，網站上線後再買（步驟見 DEPLOY.md「之後」第 1–2 點） |
| Neon（資料庫） | 資源 `jcphotovision-neon`（Vercel Storage → Neon） | ✅ 已連到專案；第一次部署已套用全部 7 個 migration。整合另外帶了 `AWS_*`、`NEON_AUTH_*`、`NEON_DATA_API_URL`、`NEON_AI_GATEWAY_*` 等變數，網站沒用到，留著無妨 |
| Resend（Email） | 先在 <https://resend.com> 用工作室信箱直接註冊（DEPLOY.md 步驟 3 的 B）；Vercel 的 Native 整合要網域，之後再說 | ⏳ 待註冊並加入 `RESEND_API_KEY` |
| Vercel Blob（照片） | Store `jcphotovision-photos`（`store_swN5BJGu9fyn0Kw6`），**Public**，iad1 | ✅ 已建立並連到專案（三個環境都有 `BLOB_READ_WRITE_TOKEN`）。只放後台上傳的照片；網站原本的作品照在 `public/photos`（88 張 × 大小兩份，約 23 MB），跟著程式部署 |

## 搬到新 Vercel 帳號：檢查清單

標 👤 的要由擁有者在網頁上做（付款、同意條款、OAuth、密碼），agent 不要代做。

- [x] repo 轉到 `jcphotovision/jcphotovision`
- [x] 建立 Vercel 專案 `jcphotovision`，本機已連結
- [x] 環境變數 `PAYMENT_PROVIDER=mock`、`ADMIN_EMAIL=jcphotovision02@gmail.com`（Config，三個環境）
- [x] GitHub 已連到專案（`vercel git connect` 回報 *already connected*）；推 `main` 會自動部署正式站
- [x] Neon：`jcphotovision-neon`，`DATABASE_URL`、`DATABASE_URL_UNPOOLED` 已設定
- [ ] 👤 `ADMIN_PASSWORD`（Sensitive，勾 Production 和 Preview；Development 不需要，本機用 `.env`）——密碼不要出現在對話或檔案裡。**第一次部署就是因為缺這個而失敗**（*Set ADMIN_PASSWORD … before seeding*）
- [x] Blob：`jcphotovision-photos`（Public、iad1），agent 用 `vercel blob create-store … --yes` 建立並連到專案
- [ ] 👤 Resend（先不用網域）：到 <https://resend.com> 用 jcphotovision02@gmail.com 註冊 → **API Keys** 建一把 → Vercel 新增 `RESEND_API_KEY`（Sensitive，勾 Production 和 Preview；Development 不需要，本機用 `.env`）。`EMAIL_FROM` 先不設（預設從 `onboarding@resend.dev` 寄，只能寄到 Resend 帳號的信箱）
- [ ] agent：確認 `vercel env ls` 有上面所有變數後 **Redeploy** 最新的正式部署（或推 `main`）
  - Build Logs 應出現 `All migrations have been successfully applied.`、`Seeded the studio's starting data.`、`0 sample bookings`（初始資料用新名稱與聯絡方式；**不寫入假客戶、假預約、假詢問**）
  - 檢查首頁、/contact（Email、電話）、/admin/login
- [ ] 👤 登入後台測試：Settings → Home page photo → **Upload photo**、存檔；前台預約一次（客戶 Email 先用工作室信箱）
- [ ] 👤 確認舊 Vercel 帳號已完全關閉（舊網址 2026-12-13 已是 404）

**之後（網站上線後）：買網域並讓 Resend 用自己的網域寄信** → 照 [DEPLOY.md「之後：從 Demo 到正式上線」](DEPLOY.md) 第 1–2 點：買 `jcphotovision.com`、在 Resend 加網域、把 Resend 給的 DNS 記錄加到 Vercel（agent 可用 `vercel dns add`）、Verify、設定 `EMAIL_FROM="Jcphotovision <hello@jcphotovision.com>"`、Redeploy。`RESEND_API_KEY` 不用換。

## Repo 目前狀態

- 以 `git status` 和 `git log origin/main -3` 為準（這份文件不追蹤 commit 編號）。
- Vercel 部署清單：`vercel ls jcphotovision`；某次部署的建置紀錄：`vercel inspect <部署網址> --logs`。
- 已知的建置警告（目前無害）：npm 提示 `@prisma/client`、`@prisma/engines`、`prisma`、`esbuild` 的 install scripts *not yet covered by allowScripts*。專案自己的 `postinstall` 會執行 `prisma generate`，migration 和 tsx 都正常；如果之後 npm 改成直接擋掉，用 `npm install-scripts approve <套件>` 把它們加入允許清單。

## 給 agent 的工作注意事項

- **跟擁有者溝通用繁體中文**；網站前台與後台的介面文字維持英文。
- **commit／push 前要先問**，每次 push 都要擁有者明確同意。不要 commit `.env` 或資料庫檔。
- **不要讀取或處理密碼**（`ADMIN_PASSWORD`、API Key）。本機測試後台需要登入時，請擁有者自己登入。
- 本機開發：
  - 資料庫：`npx prisma dev --name jasmine --detach`（Postgres 在 localhost:51214），連線字串在 `.env`。
  - 套用 migration：`npx prisma migrate deploy`；初始資料：`npm run db:seed`、`npm run db:upgrade`（要測試用的假客戶／假預約，先設 `SEED_SAMPLE_CLIENTS=1`，只限本機）。
  - 檢查資料庫結構是否和 schema 一致（唯讀）：`npx prisma migrate diff --from-url "<DATABASE_URL_UNPOOLED>" --to-schema-datamodel prisma/schema.prisma --exit-code`。
  - ⚠️ **絕對不要**把本機或正式資料庫當成 `--shadow-database-url`：它會被清空。`prisma migrate reset`／`db:reset` 要先問過擁有者。
- 部署流程：`vercel-build` = `prisma migrate deploy && tsx prisma/seed.ts && tsx prisma/upgrade.ts && next build`。資料修正寫成 migration 或 `prisma/upgrade.ts` 的新版本，只改「仍是舊預設值」的資料，不覆蓋後台改過的內容。
- Windows 環境：
  - Vercel CLI（69.x）裝在擁有者的 PowerShell 全域（`%APPDATA%\npm`）；在 Claude 桌面版裡要用擁有者的終端機執行 `vercel` 指令，Git Bash 找不到它。CLI 建議 Node 22+，本機 Node 20 也能用。
  - PowerShell 會把逗號清單拆開：環境要寫成 `-e production -e preview -e development`，不要寫 `production,preview,development`。
  - ⚠️ `vercel link`、`vercel env pull` 和帶 `--yes` 的 `vercel blob create-store` 會把**所有正式環境變數**（含正式資料庫網址與密碼）寫進本機 `.env.local`；Next.js 會優先讀它，本機開發就會連到**正式資料庫**。用完請刪掉 `.env.local`（它不進 git），並確認 `.gitignore` 沒被加上 `.env*`（會蓋到 `.env.example`）。
  - PowerShell 5.1 的 `*>` 輸出是 UTF-16；Git Bash 傳 `/photos/...` 這類參數要加 `MSYS_NO_PATHCONV=1`。
- 照片：`public/photos` 是攝影師本人作品（大圖＋`-sm` 小圖，清單在 `prisma/photos.ts`）；不要用圖庫照片。後台上傳的照片走 `src/lib/uploads.ts`（Blob；本機存 `public/uploads`，不進 git）。
- ⚠️ `/photos/*` 讓瀏覽器快取一年（`next.config.ts` 的 `headers()`）：要換掉某張作品照時，**用新檔名**（大圖和 `-sm` 都要），不要用同一個檔名覆蓋，否則老訪客會一直看到舊照片。作品照留在 `public`、不搬到 Blob：Hobby 方案 Blob 每月只有 10 GB 流量（超過會停用 30 天），網站靜態檔有 100 GB；速度兩者差不多。
- 正式站的資料不要直接改；正式資料庫只透過部署時的 migration／upgrade 修改。
