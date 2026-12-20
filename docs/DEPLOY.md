# 部署 Demo 版到 Vercel（免費方案）

目標：先給攝影師看一個「真的能用」的 Demo——資料庫、Email、預約流程都是真的，只有付款用**模擬結帳**（不會扣款）。全部用免費方案：

| 服務 | 用途 | 免費方案 |
| --- | --- | --- |
| Vercel Hobby | 網站與後端程式 | 個人／非商業用途免費 |
| Neon（Vercel Marketplace） | PostgreSQL 資料庫 | 0.5 GB 儲存、每月 100 CU-hours |
| Resend（Vercel Marketplace） | 寄送 Email | 每月約 3,000 封、每天 100 封 |
| 金流 | 模擬結帳（`PAYMENT_PROVIDER=mock`） | 不需要 Stripe |

> 程式已經準備好：每次部署會自動「建立／更新資料表 → 資料庫是空的才寫入工作室的初始資料（設定、管理員、營業時間、服務與方案、作品集、合約範本；**不含**假客戶、假預約）→ 必要時把舊的服務目錄升級成新版（8 個服務 × Bronze／Silver／Golden）→ 建置網站」（`vercel.json` → `npm run vercel-build`）。重新部署**不會**清掉已經送出的預約。

---

## 步驟 1：建立 Vercel 專案

1. 用工作室的 Vercel 帳號登入（Hobby 方案），到 **Account Settings → Authentication / Login Connections** 連接 GitHub。
2. **Add New… → Project** → Import Git Repository。如果清單裡沒有 `jcphotovision/jcphotovision`：按 **Adjust GitHub App Permissions**，把 Vercel 的 GitHub App 安裝到 **jcphotovision** 組織，並允許存取這個 repo，再回來按 **Import**。
   - Repo 要維持 **Public**：Hobby 方案不能部署 GitHub 組織裡的 Private repo（要 Pro）。
3. Framework 會自動偵測為 Next.js；Build Command 不用改（`vercel.json` 已指定）。
4. 展開 **Environment Variables**，先加入下面三個（其他之後再加）：

   | Name | Value |
   | --- | --- |
   | `ADMIN_EMAIL` | 後台登入用的 Email（例如你自己的信箱） |
   | `ADMIN_PASSWORD` | 後台密碼——**自己設一組新的強密碼**，不要用本機 `.env` 那組 |
   | `PAYMENT_PROVIDER` | `mock` |

5. 按 **Deploy**。第一次部署會**失敗**（因為還沒有資料庫）——這是正常的，繼續步驟 2。

## 步驟 2：加入 Neon 資料庫

1. 進入專案 → 上方 **Storage** → **Create Database** → 選 **Neon** → **Continue**。
2. Plan 選 **Free**；Region 選 **US East (N. Virginia)**（和 Vercel 免費方案預設的 Functions 地區 Washington, D.C. 相同，連線最快）。
3. 建立後按 **Connect Project**，勾選 **Production、Preview、Development** 全部環境；**Custom Prefix 留空**（程式讀的是 `DATABASE_URL` 與 `DATABASE_URL_UNPOOLED`）。
4. 到 **Settings → Environment Variables** 確認多了 `DATABASE_URL`、`DATABASE_URL_UNPOOLED`。

## 步驟 3：加入 Resend（Email）

Vercel Marketplace 的 **Resend email**（Native integration）一定要填**你擁有的網域**。依有沒有網域，二選一：

**A. 有網域（建議；本專案用 `jcphotovision.com`）**

1. 先買網域：專案 → **Settings → Domains → Add Domain** → 輸入網域 → **Buy**（DNS 會由 Vercel 管理）。同時加上 `www` 並設定轉到主網域。
2. 專案 → **Integrations**（或 <https://vercel.com/marketplace/resend>）→ 選上方 Native 的 **Resend email** → **Install**：Domain 選你的網域、Region **North Virginia (us-east-1)**、Plan **Free**，連到這個專案、三個環境都勾、Prefix 留空。
3. 確認 Environment Variables 多了 `RESEND_API_KEY`，並等 Resend 顯示網域驗證通過（如果它列出 SPF／DKIM 的 DNS 記錄沒有自動加上，到 Vercel → Domains → 該網域 → DNS Records 補上）。
4. 設定 `EMAIL_FROM="Jcphotovision <studio@jcphotovision.com>"`（三個環境），再 Redeploy。這個地址只用來寄信；客戶按回覆會寄到後台設定的工作室 Email。這樣確認信、收據就能寄給任何客戶。

**B. 沒有網域（只適合 Demo）**

1. 到 <https://resend.com> 用工作室信箱註冊 → **API Keys** 建一把 Key。
2. 在 Vercel 專案 → Settings → Environment Variables 新增 `RESEND_API_KEY`（Sensitive，勾 Production 和 Preview；Development 不需要，本機用 `.env`）。
3. **限制**：Resend 只允許從 `onboarding@resend.dev` 寄信，而且**只能寄給你的 Resend 帳號 Email**。所以 Demo 期間：
   - 測試預約／詢問時，「客戶 Email」請填**你的 Resend 帳號 Email**，才收得到確認信與收據。
   - 寄給其他地址的信會在後台 **Emails** 顯示 *Failed*，並附上 Resend 的錯誤說明——網站其他功能不受影響。
   - 想讓攝影師用自己的信箱測試：在 Resend 驗證一個你擁有的網域（見文末「之後」），再設定 `EMAIL_FROM`。
4. `EMAIL_FROM` 目前**不用設**（預設就是 `Jcphotovision <onboarding@resend.dev>`）。

## 步驟 4：加入 Vercel Blob（後台上傳照片）

後台的首頁照片、About 照片、服務與方案封面都可以直接上傳照片；照片存在 Vercel Blob。

1. 專案 → 上方 **Storage** → **Create Database** → 選 **Blob** → **Continue**。
2. 名稱隨意（例如 `jcphotovision-photos`）；**Access 一定要選 Public**（網站訪客要能看到照片；建立後不能更改）；Region 選 **US East / Washington, D.C. (iad1)**。
3. 建立後連到這個專案，勾選 **Production、Preview、Development** 全部環境，**Custom Prefix 留空**。
4. 到 **Settings → Environment Variables** 確認多了 `BLOB_READ_WRITE_TOKEN` 或 `BLOB_STORE_ID`（較新的專案用後者，搭配 Vercel 的 OIDC 登入，不用 Token；兩種程式都支援）。
5. 要等**重新部署**（下一步）之後才會生效；在那之前上傳會顯示 *Photo uploads aren't switched on yet*。

> 照片會先在瀏覽器裡縮成最長邊 2400 px 的 WebP（另存一份 1000 px 的小圖給縮圖用），每張通常只有幾百 KB，手機原圖也能很快上傳。

## 步驟 5：重新部署

1. 專案 → **Deployments** → 最新一筆右側 **⋯ → Redeploy**。
2. 在 Build Logs 會看到：
   - `All migrations have been successfully applied.`（建立資料表）
   - `Seeded the studio's starting data.`（寫入工作室設定、後台帳號、8 個服務與 24 個方案、作品集；不會寫入假客戶或假預約）
   - 已經部署過舊版的資料庫會多一行 `Catalogue upgraded to version 2: archived 4 old services, added 8.`：舊服務會被封存（舊預約保留），換成新的 8 個服務；之後每次部署都只會顯示 `Catalogue is up to date`。
   - 換上攝影師作品的那次部署會顯示 `Catalogue version 3: new photos on … services, … replaced 7 demo collections with 7.`：首頁主圖、About 圖、服務封面和作品集全部換成她的照片，並移除舊的 Unsplash 作品集（攝影師自己建立或改過封面的作品集會保留）。
   - 改成 Tallahassee 的那次部署會顯示 `Catalogue version 4: studio settings moved to Tallahassee (time zone now America/New_York).`：地點、時區（美東）和 Demo 電話／預約地點都改到 Tallahassee，Instagram 改成 `@jcphotovision`；如果已經在後台改過這些設定，就不會被覆蓋。
3. 部署完成後打開 `https://<專案名稱>.vercel.app`。

## 步驟 6：部署後設定（後台）

1. 前往 `https://<專案名稱>.vercel.app/admin`，用步驟 1 的 `ADMIN_EMAIL` / `ADMIN_PASSWORD` 登入。
2. **Settings → Studio → Email** 已是工作室信箱 `jcphotovision02@gmail.com`：網站上顯示的聯絡信箱、「有新預約／新詢問」的通知，以及客戶回信都用這個地址。注意：網域驗證之前，Resend 只能寄到**你的 Resend 帳號 Email**——如果 Resend 帳號不是用這個 Gmail 註冊的，給工作室的通知會在 **Emails** 顯示 *Failed*（和步驟 3 說的客戶信件限制一樣），驗證網域後就會正常。
3. 依需要調整營業時間、方案價格等（都會即時生效）：
   - **Services**：每個服務底下的 Bronze／Silver／Golden 方案——名稱、說明、價格、時長（可寫 *Half day* 之類的顯示文字）、訂金、張數與服裝／背景／地點數、限時優惠價、暫停接單。
   - 服務層級：封面、發布／隱藏／草稿／封存、立即預約或人工審核、只接受諮詢或報價、自己的營業時間、合約與問卷、加購項目。
   - **Discount codes**（優惠碼）、**Questionnaires**（預約問卷）、**Contracts**（可建多份合約並指定給服務或方案）。

## 步驟 7：完整測一次

1. 前台 **Book a session** → 選方案、日期時間 → 填資料（Email 用你的 Resend 帳號 Email）→ 簽名 → **Pay deposit**。
2. 看到 *Demo mode · simulated payment* 頁面 → **Simulate successful payment** → 出現 *You're booked*。
3. 信箱應收到：預約確認信（含收據與 `.ics` 行事曆檔）＋給工作室的新預約通知。
4. 後台 **Bookings** 看得到這筆預約（狀態 Confirmed、已付訂金）；**Emails** 看得到每封信的寄送狀態。
5. 前台 **Contact** 送一則訊息 → 收到自動回覆信，後台 **Inquiries** 看得到。
6. 後台 **Settings → Home page photo** → **Upload photo** 上傳一張照片 → 調整焦點與濾鏡 → **Save settings** → 首頁換成新照片。
7. **Proposal & Wedding Sessions** 頁面的 *Request a custom quote*、**Creativity Sessions** 的 *Request a collaboration* → 後台 **Inquiries** 打開該筆 → *Send offer* → 客戶收到專屬連結，選時間、簽約、付訂金。

---

## 給攝影師看之前

- 把網址 `https://<專案名稱>.vercel.app` 給攝影師即可；後台帳密只給需要的人。
- 正式站不會寫入假客戶／假預約／假詢問：後台的 Bookings、Clients、Inquiries 一開始是空的，會出現的都是真的。
- 網站照片都是攝影師在 Booksy 上的作品（`public/photos`），不再使用 Unsplash 示意圖。

## 已知限制（Demo 期間）

| 項目 | 說明 |
| --- | --- |
| Vercel Hobby | 僅限非商業用途：給攝影師看 Demo 可以；**正式接客收錢前**要升級 Pro（約 $20/月） |
| Neon 冷啟動 | 免費資料庫閒置約 5 分鐘會休眠，之後第一次開頁面會慢 1–2 秒 |
| Email 收件人 | 沒驗證網域前，只能寄到你的 Resend 帳號 Email（見步驟 3） |
| 付款 | 模擬結帳，不會扣款；正式版改用 Stripe |
| 照片儲存 | Vercel Blob 在 Hobby 方案有免費額度（[官方說明](https://vercel.com/docs/vercel-blob/usage-and-pricing)：約每月 1 GB 儲存、10 GB 流量）；超過不會收費，但會暫停存取直到額度恢復。每張上傳照片約 0.3–1 MB |
| 防濫用 | 已內建：後台登入錯 5 次鎖 15 分鐘、聯絡表單每 IP 每小時 5 則、預約每 IP 每小時 10 次 |

## 常見問題

- **Build 失敗：`Environment variable not found: DATABASE_URL`** → 步驟 2 還沒完成，或 Neon 沒連到 Production 環境。
- **Build 失敗：`Set ADMIN_PASSWORD…`** → 步驟 1 的 `ADMIN_PASSWORD` 沒設（只有第一次寫入初始資料時需要）。
- **想清空資料重來** → Vercel → Storage → 你的 Neon 資料庫 → **Open in Neon** → Branches → 把 `main` 分支 **Reset** 或刪掉重建，然後 Redeploy（會重新寫入初始資料）。這會刪除所有預約，請確定再做。
- **上傳照片顯示 *Photo uploads aren't switched on yet*** → 步驟 4 的 Blob 還沒連到專案，或連好之後還沒 Redeploy。
- **上傳照片顯示 *The photo couldn't be saved*** → 多半是 Blob 建成了 Private：Vercel → Storage 刪掉它，照步驟 4 重建一個 **Public** 的，再 Redeploy。
- **改了 `ADMIN_PASSWORD` 但登不進去** → 密碼只在第一次寫入初始資料時使用；之後改環境變數不會改到已存在的帳號。

---

## 之後：從 Demo 到正式上線

1. ✅ 網域（2026-12-19 完成）：`jcphotovision.com` 是主網域，`www.jcphotovision.com` 和 `jcphotovision.vercel.app` 用 308 轉過去（專案 → **Settings → Domains**）。Vercel 買網域時預設把 `www` 當主網域，已經改過來。換主網域之後要 **Redeploy**，Email 裡的連結、標準網址和 sitemap 才會跟著換（程式讀 Vercel 的 `VERCEL_PROJECT_PRODUCTION_URL`；沒有另外設 `APP_URL` 的話）。
2. ✅ 讓 Resend 用自己的網域寄信（2026-12-19 完成；適用步驟 3 選 B、已在 resend.com 有帳號的情況；`RESEND_API_KEY` 不用換）：
   1. 登入 <https://resend.com> → **Domains → Add Domain** → 填 `jcphotovision.com`，Region 選 **North Virginia (us-east-1)**。
   2. Resend 會列出要加的 DNS 記錄：`resend._domainkey`（TXT）、`send` 和 `rsend`（CNAME，指向 `*.forge.rmta.net`，這是 Resend 的寄信主機）。`_dmarc` 的 DMARC（TXT）是建議項目，還沒加。
   3. 到 Vercel → **Domains** → `jcphotovision.com` → **DNS Records** 逐筆新增（名稱、類型、值、MX 的 Priority 照 Resend 顯示的填）；或請 agent 用 `vercel dns add jcphotovision.com <名稱> <類型> <值>` 新增。
   4. 回 Resend 按 **Verify**，等狀態變成 *Verified*（通常幾分鐘，最久可能數小時）。
   5. Vercel 專案的 `EMAIL_FROM="Jcphotovision <studio@jcphotovision.com>"`（三個環境）→ 確認 *Verified* 之後才 **Redeploy**。之後確認信、收據就能寄給任何客戶；客戶按回覆會寄到後台設定的工作室 Email。
3. 升級 Vercel Pro；Neon 視用量升級。
4. 串 Stripe（只收訂金；尾款線下收、在後台記錄）：
   1. 👤 準備一個**美國**的 Stripe 帳號，名稱、網站與銀行帳戶都屬於實際收款的人；完成身分驗證，並升級 Vercel Pro（Hobby 不能商用）。
   2. 先在 Stripe 的測試環境跑：`PAYMENT_PROVIDER=stripe`、`STRIPE_SECRET_KEY`（測試金鑰）、`STRIPE_WEBHOOK_SECRET`。金鑰由擁有者自己貼到 Vercel 的 Environment Variables（Sensitive），不要貼在對話裡。
   3. Webhook 指向 `https://jcphotovision.com/api/webhooks/stripe`（要用主網域：Stripe 不會跟著轉址走），事件選 `checkout.session.completed`、`checkout.session.async_payment_succeeded`、`checkout.session.async_payment_failed`、`checkout.session.expired`。
   4. 開通前要先改的程式：結帳期限剛好等於 Stripe 的最短 30 分鐘，要多留一點時間；客戶在保留時間過後才付款時，要先確認時段沒有被別人訂走。
   5. 測試通過後才換成正式金鑰和正式的 Webhook 密鑰，Redeploy，再用一筆小額真實付款和退款確認。
5. 在後台確認服務、方案、價格都是真實的（初始資料是預設目錄）。

## 本機開發（改用 PostgreSQL 之後）

```bash
npx prisma dev --name jasmine   # 啟動本機 Postgres，會印出一個 postgres:// 網址
# 把網址填進 .env 的 DATABASE_URL 與 DATABASE_URL_UNPOOLED（範例見 .env.example）
npm run db:migrate              # 建立資料表
npm run db:seed                 # 寫入初始資料（資料庫有資料時自動跳過）；要測試用的假客戶／假預約：先設 SEED_SAMPLE_CLIENTS=1
npm run dev
```

修改 `prisma/schema.prisma` 後用 `npm run db:migrate:new` 產生新的 migration 並 commit；部署時會自動套用。
