# Jcphotovisions — 攝影事業一站式平台 細部規劃

> 目標：把「作品集展示、服務方案、線上預約、合約簽署、訂金付款、後台營運、客戶相簿交付、客戶專區」整合在同一個平台，取代多個 SaaS 訂閱（如 Pixieset / HoneyBook / Calendly / Dubsado）。
>
> 風格：Apple 式的現代極簡 + 奢華雜誌感（Luxury Editorial），全站 RWD，桌機與手機都順暢。

---

## 1. 技術架構

| 層級 | 選擇 | 理由 |
| --- | --- | --- |
| 前後端框架 | **Next.js 16（App Router）+ TypeScript** | 同一套程式碼處理前台、後台與 API；Server Components 與 Server Actions 減少 API 樣板 |
| 樣式 | **Tailwind CSS v4** + 自訂 Design Tokens | 快速做出一致的 Apple 風格 UI，RWD 友善 |
| 字體 | Inter（介面）+ Cormorant Garamond（標題點綴） | 前者帶來 Apple 式的俐落感，後者營造奢華雜誌感 |
| 資料庫 | **Prisma ORM** + **PostgreSQL**：Vercel 上用 Neon，本機用 `npx prisma dev`；資料表變更用 Prisma Migrate | 開發與正式環境一致；部署時自動套用 migration |
| 驗證 | 自建 Session 驗證（bcrypt 雜湊 + DB Session + httpOnly Cookie），角色分為 `ADMIN` / `CLIENT` | 依賴少、可控、好稽核 |
| 金流 | **Stripe**（工作室在美國營運）。Payment Provider 抽象層：`mock`（開發用模擬結帳）、`stripe`（Stripe Checkout + Webhook） | 沒有金鑰也能把完整流程跑通；換金流不動業務邏輯 |
| 檔案儲存 | Storage 抽象層：開發存本機，正式環境用 S3 / Cloudflare R2（第三階段） | 高解析度原圖需要私有儲存與簽章下載 |
| Email | **Resend**（REST API）＋ Outbox：每封信先存進 `EmailLog` 再寄出；沒有 `RESEND_API_KEY` 時只存不寄，可在後台預覽 | 寄信失敗不會遺失，可在後台重寄；同一通知不會重複寄 |
| 部署 | **Vercel**（App）+ Neon（Postgres）+ Resend（Email），之後加 R2 / Vercel Blob（照片）。步驟見 [DEPLOY.md](DEPLOY.md) | 全部由 Vercel 託管、帳單合併 |

### 1.1 目錄結構

```
src/
  app/
    (site)/                 前台（作品集、服務、關於、聯絡、預約）
      book/                 預約精靈：方案 → 加購 → 日期時段 → 資料 → 合約簽署 → 付訂金
      checkout/mock/        開發用模擬結帳頁
    admin/
      login/                後台登入
      (panel)/              後台（需 ADMIN）：總覽、預約、客戶、方案、加購、可預約時段、詢問單、設定
    portal/                 客戶專區（第四階段）
    g/[slug]/               客戶相簿（第三階段）
    api/
      availability/         查詢某日可預約時段
      webhooks/stripe/      Stripe Webhook
  components/               UI 元件（site / admin / ui）
  lib/                      db、auth、時區、可預約計算、金流、合約、金額格式化
prisma/
  schema.prisma             資料模型
  seed.ts                   Demo 資料（方案、加購、作品集、時段、合約範本、管理員）
docs/PLAN.md                本文件
```

### 1.2 Demo 素材

攝影師的主力是**人像攝影**，因此服務與作品集都以人像為核心：

| 服務類別 | 方案 |
| --- | --- |
| Portraits（個人人像，主力） | The Essential、The Signature（主打）、The Editorial（含造型與妝髮） |
| Couples & Engagement | Couples Session、Engagement Story |
| Family & Maternity | Family Session、Maternity Session |
| Personal Branding | Headshot Express、Brand Story |

網站照片全部是攝影師在 Booksy 上的真實作品（2026-12-13 起取代原本的 Unsplash 示意圖）：88 張網頁尺寸的照片放在 `public/photos`（每張有大圖與 `-sm` 小圖，`src/lib/image-loader.ts` 依寬度挑選），清單在 `prisma/photos.ts`。作品集分成 7 組（`prisma/portfolio.ts`）：Milestones（生日）、The Graduates（畢業）、Color Studies（創意主題）、Glow（棚拍美妝）、Family Ties（家庭）、New Life（孕婦與新生兒）、Modern Men（男士）。Booksy 上沒有婚禮或活動照片，所以 Proposal & Wedding 暫用孕婦情侶照、Event 暫用家族大合照當封面；4 張內衣風格的照片沒有放上網站。圖片網址存在資料庫中，之後可在後台替換。首頁推薦語、Demo 客戶與預約仍是開發用假資料，上線前需替換。

---

## 2. 資料模型（Prisma）

金額一律以「最小貨幣單位整數」（cents）儲存，避免浮點誤差。

| 模型 | 用途 | 重點欄位 |
| --- | --- | --- |
| `User` | 登入帳號 | email、passwordHash、role（ADMIN / CLIENT） |
| `Session` | 登入工作階段 | tokenHash、expiresAt |
| `Client` | 客戶 CRM 資料（可無登入帳號） | name、email、phone、notes、userId? |
| `ServiceCategory` | 服務（前台的一張服務卡片，例如 Studio Sessions） | slug、name、coverImage、status（DRAFT / PUBLISHED / HIDDEN / ARCHIVED）、mode（BOOKABLE / CONSULTATION_ONLY / QUOTE_ONLY）、bookingMode（INSTANT / APPROVAL）、可接受的報價／諮詢／合作申請、customAvailability、合約 |
| `Package` | 服務底下的方案（Bronze / Silver / Golden） | price、durationMinutes、durationLabel（例如 Half day）、訂金（沿用預設或自訂 PERCENT / FIXED）、張數與服裝／背景／地點數（未填就不顯示）、限時優惠價、bookingMode 覆寫、合約覆寫、isActive（暫停）、isFeatured |
| `AddOn` | 加購項目 | price、allowQuantity、maxQuantity、適用服務與方案（多對多） |
| `DiscountCode` | 優惠碼 | code、PERCENT / FIXED、起訖日、使用上限、全部或指定服務／方案 |
| `Questionnaire` / `QuestionnaireResponse` | 預約問卷與客戶答案 | questions（JSON：簡答、段落、單選、是非、日期）、指定給服務或方案；答案以快照存在預約上 |
| `CustomOffer` | 報價／合作的專屬方案連結 | token、price、時長、訂金、到期日、status（SENT / ACCEPTED / WITHDRAWN） |
| `AvailabilityRule` | 每週營業時段 | weekday、startTime、endTime、serviceId（空白 = 工作室預設；有值 = 該服務自己的時段） |
| `BlockedDate` | 休假 / 不開放日 | date、reason |
| `BusinessSettings` | 商家設定（單列） | 名稱、聯絡方式、幣別、時區、時段間隔、緩衝時間、最短預約提前、最遠可預約天數、預設訂金（$50）、審核後付款期限、catalogVersion |
| `Booking` | 預約 | reference、status、startAt / endAt、價格快照、depositAmount、amountPaid、holdExpiresAt |
| `BookingAddOn` | 預約加購明細（快照） | name、unitPrice、quantity |
| `ContractTemplate` | 合約範本 | body（含 `{{client_name}}` 等變數）、isDefault |
| `Contract` | 已簽署合約 | 內文快照、bodyHash（SHA-256）、signedName、signature（手寫簽名圖）、signedAt、IP、User-Agent |
| `Invoice` / `InvoiceItem` | 發票 / 請款單（第二階段） | number、status、dueDate、items |
| `Payment` | 付款紀錄 | amount、type（DEPOSIT / BALANCE）、provider、providerRef、status |
| `PortfolioCollection` / `PortfolioImage` | 公開作品集 | slug、coverImage、images |
| `Gallery` / `GalleryImage` | 客戶私人相簿（第三階段） | accessCode、allowDownload、selectionLimit、isFavorite、originalKey |
| `Inquiry` | 詢問與申請 | kind（GENERAL / QUOTE / CONSULTATION / COLLABORATION）、serviceId、details（表單欄位）、status（含 APPROVED / DECLINED） |

### 2.1 預約狀態機

```
              簽約＋建立付款                 訂金付款成功（Webhook / 模擬）
  [選方案] ─────────────────▶ PENDING_PAYMENT ─────────────────▶ CONFIRMED ──▶ COMPLETED
     │                             │  保留時段 30 分鐘                │
     │ 需人工審核                   └── 逾時未付 → 時段自動釋放          └──▶ CANCELLED
     ▼                             ▲
  REQUESTED ──── 攝影師核准 ────────┘（付款期限預設 72 小時，最晚到拍攝開始；訂金 $0 則直接 CONFIRMED）
     └──── 攝影師婉拒 ──▶ DECLINED
```

- 未付款的預約只會「暫留」時段 30 分鐘，避免有人佔位不付款。
- 付款成功的處理是**冪等**的（Webhook 重送、使用者重新整理都不會重複入帳）。

### 2.2 可預約時段計算

1. 取當天星期的營業時段（可多段，例如 09:00–12:00、14:00–19:00）。
2. 依「時段間隔」產生候選開始時間，且「開始時間＋方案時長」不能超出營業時段。
3. 排除：休假日、早於「現在＋最短提前時數」、晚於「最遠可預約天數」、與既有預約（含前後緩衝時間）重疊者。
4. 所有時間以**商家時區**計算後轉成 UTC 存放，避免客戶所在時區造成錯亂。

### 2.3 合約電子簽署

- 由合約範本帶入客戶姓名、方案、日期、總價、訂金等變數，產生內文快照。
- 客戶需勾選同意、輸入全名、並手寫簽名（Canvas）。
- 儲存內文 SHA-256、簽名圖、時間、IP、User-Agent 作為稽核證據；簽署後內文不可再改。

---

## 3. 分階段開發計畫

### 第一階段：基礎建設＋前台＋預約付訂金＋基本後台（✅ 已完成）

> 已驗證：完整預約流程（選方案 → 加購 → 時段 → 資料 → 簽約 → 模擬付訂金 → 確認頁）、時段衝突與緩衝計算、後台改價即時反映到前台、聯絡表單、production build。
> 尚未驗證：真實 Stripe 金鑰與 Webhook（需填入 Stripe 測試金鑰後以 `stripe listen` 測試）。

**基礎建設**
- [x] Next.js + TypeScript + Tailwind 專案建立
- [x] Prisma 資料模型（一次涵蓋所有階段，之後不需大改）與 Demo 種子資料
- [x] 管理員登入（Session 驗證）
- [x] Apple 風格 Design System：毛玻璃導覽列、大字標題、留白、滾動漸入動畫、RWD

**前台**
- [x] 首頁：全幅主視覺、精選作品、服務介紹、拍攝流程、客戶推薦、CTA
- [x] 作品集：分類瀏覽、作品集詳細頁（瀑布流＋燈箱）
- [x] 服務與方案：類別 → 方案列表 → 方案詳細頁（內含項目、加購、訂金說明）
- [x] 關於我、聯絡表單（存進資料庫）

**預約流程**
- [x] 選方案 → 選加購（可選數量）→ 選日期與時段（即時計算）→ 填寫資料 → 閱讀並簽署合約 → 付訂金 → 預約確認頁
- [x] 金流抽象層：`mock`（開發用模擬結帳）與 `stripe`（Stripe Checkout + Webhook）

**後台（Phase 1 範圍）**
- [x] 總覽：本月營收、已收訂金、即將到來的拍攝、新詢問數
- [x] 預約管理：列表、篩選、詳細頁（合約、付款、改狀態、登記現金/轉帳付款）
- [x] 方案、加購、服務類別管理：**改價格與內容免改程式碼**
- [x] 可預約時段：每週營業時間、休假日
- [x] 客戶列表、詢問單、商家設定、合約範本編輯

### Email 通知與付款修正（✅ 已完成）
- [x] 詢問單：自動回覆客戶「已收到」＋通知攝影師（回信直接回給客戶）
- [x] 付訂金成功：預約確認信＋電子收據（方案、加購、已付、尾款、收據編號）＋ .ics 行事曆附件；同時通知攝影師
- [x] 後台登記付款：可選擇寄收據給客戶；「不付訂金直接確認」也會寄確認信
- [x] 後台「Emails」：所有寄出的信件紀錄、HTML 預覽、純文字版、失敗重寄
- [x] 作廢付款：手動登記錯誤的付款可作廢（保留刪除線紀錄、尾款自動回補）；線上刷卡付款需在 Stripe 退款

### 服務與方案改版（✅ 已完成，2026-12）
- [x] 每個攝影服務是一張主卡片，底下巢狀 Bronze / Silver / Golden 方案；前台預約首頁只顯示服務，選了服務才顯示方案
- [x] 預設 8 個服務與價格／時長（Studio、Outdoor、Graduation Studio、Graduation Outdoor、Event、Proposal & Wedding、Headshot、Creativity），全部可在後台修改；包含張數、內容等未定案的項目一律留白、不顯示
- [x] 後台：新增、改名、複製、排序、封存、隱藏、草稿預覽服務；方案的價格、時長、顯示文字、訂金（預設 $50 或自訂固定／百分比）、張數與服裝／背景／地點數、限時優惠價、暫停接單、封面
- [x] 加購項目、問卷、合約可指定給整個服務或單一方案；合約可建多份
- [x] 優惠碼（百分比或固定金額、期間、使用上限、指定服務／方案）—— 例如畢業季、學生優惠
- [x] 每個服務（或方案）可選「立即預約」或「人工審核」；審核制：客戶送出申請 → 後台核准後寄付款連結／婉拒信
- [x] 只接受諮詢或報價的服務；婚禮可申請客製報價與諮詢；Creativity 有獨立的合作申請表（審核後以自訂合作價格寄出專屬連結）
- [x] 每個服務可設定自己的每週可預約時段
- [x] 舊資料升級腳本（`npm run db:upgrade`，部署時自動執行）：舊服務封存、舊預約保留

### 第二階段：營運後台進階
- 行事曆檢視（月 / 週），拖曳調整預約
- 發票 / 請款單：建立、寄送、尾款線上付款連結、逾期提醒
- 營收報表：月營收、各方案營收、訂金 vs 尾款、匯出 CSV
- 客戶 CRM 詳細頁：歷史預約、付款、合約、備註、標籤
- 退款與取消政策處理

### 第三階段：客戶相簿系統
- 後台批次上傳修圖成品（拖曳上傳、進度條），自動產生網頁版縮圖 / 浮水印預覽
- 原圖存放私有儲存空間（S3 / R2），以短效簽章網址下載
- 客戶相簿：密碼保護、到期日、精選上限（例如選 30 張精修）
- 客戶可標記最愛、留言、送出選片；管理員看到選片清單並可匯出檔名
- 單張下載與整本 ZIP 下載（高解析度），下載紀錄

### 第四階段：客戶專區（Client Portal）
- Email 魔法連結登入（免密碼）或設定密碼
- 我的預約、合約（可下載 PDF）、付款紀錄與線上付尾款、我的相簿

### 第五階段：通知、SEO 與上線
- Email 通知（剩餘）：拍攝前提醒、相簿上線、尾款提醒、取消通知（以 Vercel Cron 排程）
- SEO：metadata、Open Graph、sitemap、結構化資料（LocalBusiness / Product）
- 多語系（英文 / 繁中）、Google Analytics
- 效能：圖片 CDN、ISR 快取、Lighthouse 90+
- 部署、網域、備份、監控（Sentry）

---

## 4. 待確認事項

1. ~~金流服務商~~ ✅ 已確認：工作室與網站在**美國**營運，使用 **Stripe**。
2. ~~幣別與時區~~ ✅ USD、`America/New_York`：工作室在 Tallahassee, FL（Booksy 地址 3048 W Tharpe St, Tallahassee, FL 32303），2026-12-13 從 Los Angeles 改過來（仍可在後台「設定」修改）。
3. **網站語言**：需求文件為英文，因此前台先以英文製作；第五階段可加入繁體中文。
4. **品牌素材**：Logo、正式作品照片、品牌色（目前以黑、白、暖灰為主）。
5. **方案內容**：各方案的修圖張數、服裝／背景／地點數、包含項目尚未定案——後台欄位都已準備好，填了才會在前台顯示。
6. **加購項目**：目前是 Demo 用的項目與價格（化妝、加時、加購修圖…），需要攝影師提供正式清單。
7. **合約內文**：目前是範本文字（例如「交件時間依方案說明」、訂金 $0 時仍寫 retainer），正式上線前請律師或攝影師確認。

---

## 5. 本機開發

```bash
npm install
cp .env.example .env      # 設定 ADMIN_PASSWORD 等
npx prisma dev --name jasmine   # 啟動本機 Postgres（另開一個終端機），把印出的 postgres:// 網址填進 .env
npm run db:migrate        # 建立資料表
npm run db:seed           # 寫入 Demo 資料（資料庫已有資料時自動跳過）
npm run dev               # http://localhost:3000
```

- 想清空重來：`npm run db:reset`（會**刪除全部資料**後重新寫入 Demo 資料，只能用在本機開發資料庫）。
- 改了 `prisma/schema.prisma`：`npm run db:migrate:new` 產生 migration 並 commit，部署時自動套用。
- 後台：`/admin`（管理員帳號密碼在 `.env` 的 `ADMIN_EMAIL` / `ADMIN_PASSWORD`）
- 金流：`PAYMENT_PROVIDER=mock` 會走模擬結帳；改成 `stripe` 並填入 `STRIPE_SECRET_KEY`、`STRIPE_WEBHOOK_SECRET`（Stripe 測試金鑰）即可走真實 Stripe Checkout。本機測試 Webhook：`stripe listen --forward-to localhost:3000/api/webhooks/stripe`。

- Email：沒有 `RESEND_API_KEY` 時信件只會存進資料庫，到後台 `/admin/emails` 預覽。要真的寄出：在 Resend 驗證網域（SPF / DKIM），填入 `RESEND_API_KEY` 與 `EMAIL_FROM`（例如 `Jcphotovisions <hello@jcphotovisions.com>`）。攝影師收到的通知會寄到後台「設定」裡的 Email。

### 5.1 已知事項
- `npm audit` 會回報 Prisma CLI（開發用工具）相依套件 `deepmerge-ts`、`effect` 的弱點；只影響開發工具，不會打包進網站。之後升級到 Prisma 7 穩定版時一併處理。
- 前台頁面目前每次請求都即時讀資料庫（確保後台改動立刻生效）；流量變大後在第五階段加上快取。

## 6. 部署（Vercel）

| 項目 | 做法 |
| --- | --- |
| 網站 | Demo 期間用免費 Hobby；正式接客前升級 Vercel Pro（Hobby 限非商業用途）。連接 GitHub 自動部署 |
| 網域 | 在 Vercel 購買或指向 `jcphotovisions.com`，自動 HTTPS |
| 資料庫 | Vercel Marketplace 安裝 **Neon Postgres**（帳單併入 Vercel）；部署時自動 `prisma migrate deploy`，空資料庫才寫入 Demo 資料 |
| Email | Vercel Marketplace 安裝 **Resend**，自動帶入 `RESEND_API_KEY`；網域在 Vercel 買的話 DNS 驗證可自動完成 |
| 金流 | Vercel Marketplace 的 **Stripe** 整合（先沙盒、再切正式）；Webhook 指向 `https://<網域>/api/webhooks/stripe` |
| 相簿原圖（第三階段） | Cloudflare R2 或 Vercel Blob，瀏覽器直傳 / 簽章網址下載（Function 單次請求上限約 4.5MB） |

✅ Demo 部署準備已完成：改用 Postgres + migration、部署時自動建表與寫入 Demo 資料、登入／聯絡表單／預約的頻率限制改存資料庫、測試用 Email 網域（example.com 等）不寄出。逐步教學見 **[DEPLOY.md](DEPLOY.md)**。

正式上線前：買網域並在 Resend 驗證、升級 Vercel Pro、串 Stripe、Functions 與資料庫放同一地區。
