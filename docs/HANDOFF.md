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
| 新網址 | <https://jcphotovision.vercel.app>（預計）、<https://jcphotovision.com>（購買中） | ⏳ 尚未部署 |
| Vercel 帳號（舊） | 專案 `jcphotovisions`，<https://jcphotovisions.vercel.app> | ⚠️ 2026-12-13 檢查時已回傳 **404**（舊專案看來已關閉）→ **正式站目前離線，直到新專案部署完成**。它最後部署的是 commit `d28d5c6`，舊的 Neon 資料庫應該也跟著消失了 |
| 網域 | `jcphotovision.com`，在 Vercel 購買（$11.90／年） | ⏳ 由擁有者下單 |
| Neon（資料庫） | Vercel Storage → Neon，Free，US East | ⏳ 待新增 |
| Resend（Email） | Vercel Marketplace 的 **Resend email**（Native），需要網域 `jcphotovision.com` | ⏳ 等網域買好 |
| Vercel Blob（照片） | Vercel Storage → Blob，**Public**，iad1 | ⏳ 待新增 |

## 搬到新 Vercel 帳號：檢查清單

標 👤 的要由擁有者在網頁上做（付款、同意條款、OAuth、密碼），agent 不要代做。

- [x] repo 轉到 `jcphotovision/jcphotovision`
- [x] 建立 Vercel 專案 `jcphotovision`，本機已連結
- [x] 環境變數 `PAYMENT_PROVIDER=mock`、`ADMIN_EMAIL=jcphotovision02@gmail.com`（Config，三個環境）
- [ ] 👤 新 Vercel 帳號連 GitHub（Account Settings → Authentication），並把 Vercel 的 GitHub App 安裝到 `jcphotovision` 組織、允許這個 repo
  - 之後 agent 執行 `vercel git connect https://github.com/jcphotovision/jcphotovision.git --yes`（之前失敗訊息：*You need to add a Login Connection to your GitHub account first*）
  - 如果 GitHub 說已經連到別的 Vercel 帳號：到**舊**帳號 Settings → Authentication 斷開 GitHub（不用刪舊專案）
- [ ] 👤 Neon：Free、US East、連到 `jcphotovision`、三個環境、**Custom Prefix 留空** → 產生 `DATABASE_URL`、`DATABASE_URL_UNPOOLED`
- [ ] 👤 Blob：**Public**、iad1、三個環境、Prefix 留空 → 產生 `BLOB_READ_WRITE_TOKEN`
- [ ] 👤 買網域 `jcphotovision.com`（專案 → Settings → Domains → Add → Buy），加上 `www` 並轉到主網域
- [ ] 👤 Resend email（Native）：Domain 選 `jcphotovision.com`、Region North Virginia (us-east-1)、Free、Prefix 留空 → 產生 `RESEND_API_KEY`
  - 如果 Resend 列出 DNS 記錄（SPF／DKIM）而沒有自動加好，agent 可以用 `vercel dns add jcphotovision.com <name> <type> <value>` 補上
- [ ] agent：網域在 Resend 驗證通過後，設定 `EMAIL_FROM="Jcphotovision <hello@jcphotovision.com>"`（只寄不收；客戶回信會到 `replyTo` = 後台設定的工作室 Email）
- [ ] 👤 `ADMIN_PASSWORD`（Sensitive，三個環境）——密碼不要出現在對話或檔案裡
- [ ] agent：確認 `vercel env ls` 有上面所有變數後部署正式站（接好 Git 後推 `main`，或 `vercel deploy --prod`）
  - Build Logs 應出現 `All migrations have been successfully applied.`、`Seeded demo data.`（新資料庫會重新寫入 Demo 資料，名稱與聯絡方式已是新的）
  - 檢查首頁、/contact（Email、電話）、/admin/login
- [ ] 👤 登入後台測試：Settings → Home page photo → **Upload photo**、存檔；前台預約一次（客戶 Email 先用工作室信箱）
- [ ] 👤 確認舊 Vercel 帳號已完全關閉（舊網址 2026-12-13 已是 404）

## Repo 目前狀態

- 最新推上 GitHub 的 commit：`99c9097`（改名為 Jcphotovision＋新聯絡方式）。新專案還沒部署過。
- 尚未 commit：`.gitignore` 加了 `.vercel`、這份 HANDOFF.md、DEPLOY.md 的 Resend 步驟更新。

## 給 agent 的工作注意事項

- **跟擁有者溝通用繁體中文**；網站前台與後台的介面文字維持英文。
- **commit／push 前要先問**，每次 push 都要擁有者明確同意。不要 commit `.env` 或資料庫檔。
- **不要讀取或處理密碼**（`ADMIN_PASSWORD`、API Key）。本機測試後台需要登入時，請擁有者自己登入。
- 本機開發：
  - 資料庫：`npx prisma dev --name jasmine --detach`（Postgres 在 localhost:51214），連線字串在 `.env`。
  - 套用 migration：`npx prisma migrate deploy`；Demo 資料：`npm run db:seed`、`npm run db:upgrade`。
  - 檢查資料庫結構是否和 schema 一致（唯讀）：`npx prisma migrate diff --from-url "<DATABASE_URL_UNPOOLED>" --to-schema-datamodel prisma/schema.prisma --exit-code`。
  - ⚠️ **絕對不要**把本機或正式資料庫當成 `--shadow-database-url`：它會被清空。`prisma migrate reset`／`db:reset` 要先問過擁有者。
- 部署流程：`vercel-build` = `prisma migrate deploy && tsx prisma/seed.ts && tsx prisma/upgrade.ts && next build`。資料修正寫成 migration 或 `prisma/upgrade.ts` 的新版本，只改「仍是舊預設值」的資料，不覆蓋後台改過的內容。
- Windows 環境：
  - Vercel CLI（69.x）裝在擁有者的 PowerShell 全域（`%APPDATA%\npm`）；在 Claude 桌面版裡要用擁有者的終端機執行 `vercel` 指令，Git Bash 找不到它。CLI 建議 Node 22+，本機 Node 20 也能用。
  - PowerShell 會把逗號清單拆開：環境要寫成 `-e production -e preview -e development`，不要寫 `production,preview,development`。
  - PowerShell 5.1 的 `*>` 輸出是 UTF-16；Git Bash 傳 `/photos/...` 這類參數要加 `MSYS_NO_PATHCONV=1`。
- 照片：`public/photos` 是攝影師本人作品（大圖＋`-sm` 小圖，清單在 `prisma/photos.ts`）；不要用圖庫照片。後台上傳的照片走 `src/lib/uploads.ts`（Blob；本機存 `public/uploads`，不進 git）。
- 正式站的資料不要直接改；正式資料庫只透過部署時的 migration／upgrade 修改。
