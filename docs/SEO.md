# SEO 與 GEO 計劃

> 目標：有人在 Google、Google 地圖，或問 ChatGPT／Perplexity／Google AI 模式「Tallahassee 人像攝影師」「FSU 畢業照攝影師」「Tallahassee headshot photographer」時，找得到 Jcphotovision，也願意點進來預約。
>
> - **SEO**（Search Engine Optimization）：讓網站在 Google、Bing 的搜尋結果和地圖裡排得前面。
> - **GEO**（Generative Engine Optimization）：讓 AI 搜尋在回答時提到、引用這個網站。AI 搜尋讀的是同一批網頁索引，再加上評論與第三方網站，所以 SEO 做好是 GEO 的前提；GEO 多要求「事實寫清楚、到處一致、別人也在講你」。
>
> **進度（2026-12-20）**：
> - 網域已買好並設成正式網址；第 3 節的技術項目已完成（第 8 點的速度除外）。
> - **Google Search Console 已完成（2026-12-20，帳號 jcphotovision02@gmail.com）**：網域已驗證，sitemap 狀態 Success、讀到 24 頁；已對首頁、畢業照、家庭照、節慶照四頁送出「要求建立索引」，當時都還沒被收錄。
> - **Bing Webmaster Tools 已完成（2026-12-20，同一個 Google 帳號登入）**：從 Search Console 匯入網站；sitemap 沒有跟著匯入，已手動提交（狀態 Processing）；同樣四頁已用 URL Submission 送出。
> - 關鍵字調查完成，見 [KEYWORDS.md](KEYWORDS.md)。攝影師確認過的事實在 [STUDIO-FACTS.md](STUDIO-FACTS.md)。
> - 三個主力業務各有一頁：`/tallahassee-graduation-photographer`、`/tallahassee-family-photographer`、`/tallahassee-holiday-photos`（文字在 `src/lib/occasions.ts`）。關於頁、常見問題、聯絡頁也補上了真實資料。
> - **搜尋店名的現況（2026-12-20）**：Google 會把 `jcphotovision` 自動改成 `photovision`；選擇不改字時，前幾名是 PrenotaPro 預約頁、Instagram、Linktree，還沒有官網。首頁和 `/about` 都已被收錄（`/about` 換上照片與自介後，2026-12-20 已再次送出要求）。PrenotaPro 頁寫著沒有可預約的服務，而且它和 Linktree 都沒有連到官網：👤 請 Jasmine 把官網連結放到各個檔案，並決定 PrenotaPro 頁要改連官網還是關閉。
> - **Yelp 擱置中（2026-12-20）**：用店名搜尋沒有現成頁面，擁有者已開始新增，停在驗證步驟。要等 Jasmine 在線上時用 (850) 559-5972 收驗證碼；`@jcphotovision.com` 還不能收信，不能用 Email 那個選項（除非先設定信件轉寄）。
> - **擁有者的重點是「讓 AI 查得到我們」（2026-12-20）**：實測結果和要做的事見第 5 節。讓 AI 代客預約的 MCP 排在後面（agent 建議等 Stripe 完成再談，擁有者還沒決定）。
> - **ChatGPT Business Hub 停在電話驗證（2026-12-20）**：店名、舊名、地址、網址都搜尋不到現成檔案，所以用「建立」新增，目前是**草稿**，還沒送審。要等 Jasmine 在線上時用 (850) 559-5972 收驗證碼，細節見第 5 節。可以和 Yelp 的驗證一起做。
> - 下一步是 👤 ChatGPT Business Hub 和 Yelp 的電話驗證、Google 商家檔案和評論，以及 STUDIO-FACTS.md 的待確認事項。
>
> 圖示：👤 = 擁有者／攝影師要做或要提供資料；🤖 = agent 改程式。

## 1. 現況（2026-12-13 檢查正式站，之後的進度見上方）

做得好的：

- 頁面是伺服器端產生的，搜尋引擎和 AI 爬蟲直接讀得到文字（不需要執行 JavaScript）。
- 每頁有自己的標題；服務頁有自己的描述；預約確認、報價、結帳、後台都已設定不被索引。
- 照片是 WebP、有小尺寸檔、有 alt 文字（只有首頁兩張大圖是空的 alt），`/photos` 有一年快取。
- 熱的時候回應很快（首頁約 0.2 秒）。

缺少或可以更好的：

| 項目 | 現況 | 影響 |
|---|---|---|
| 網域 | `jcphotovision.vercel.app`（共用的 Vercel 子網域） | 累積的排名和連結都掛在暫時網址上，之後要搬 |
| Google 商家檔案（Google Business Profile） | 不確定是否已建立 | 在地搜尋與 Google 地圖最重要的單一因素 |
| `robots.txt`、`sitemap.xml` | 都是 404 | 搜尋引擎要自己摸索有哪些頁面；也沒辦法對 AI 爬蟲表態 |
| 結構化資料（JSON-LD） | 完全沒有 | Google 和 AI 不容易確定「這是 Tallahassee 的攝影工作室、提供哪些服務、價格多少」 |
| 標準網址（canonical） | 沒有 | 預覽網址、帶參數的網址可能被當成重複頁面 |
| 分享預覽圖（Open Graph image） | 沒有 | 分享到 iMessage、Facebook、LINE 時沒有圖 |
| 標題與描述 | 首頁標題沒有地名；作品集、關於、聯絡頁共用同一段描述 | 搜尋結果不夠吸引人，也少了關鍵字 |
| 首頁 H1 | 「Portraits that feel like you.」 | 好看，但沒有「Tallahassee」「portrait photographer」 |
| 內容份量 | 服務頁約 210 字、關於頁約 220 字；全站沒提到 FSU、FAMU、TCC | 內容太薄，AI 沒有東西可以引用；錯過畢業照的在地搜尋 |
| 攝影師本人 | 名字未知，關於頁寫「Behind the lens.」 | Google 和 AI 都重視「誰拍的、有什麼經驗」（E-E-A-T） |
| 冷啟動 | 閒置後第一次開首頁約 1.5 秒以上（Neon 免費版會休眠） | 影響第一位訪客與爬蟲的速度分數 |

## 2. 第 0 階段：先決定的事（👤）

1. ✅ **買網域再開始做 SEO**：`jcphotovision.com`（2026-12-19 完成，舊網址會轉過來）。
   - 排名、外部連結、Google 商家檔案、Instagram 簡介上的網址，最好從第一天就是正式網域；之後再搬雖然可以用轉址保留大部分排名，但會多一次波動，而且各平台的網址都要重改一次。
   - 買了之後：Vercel 設定 `jcphotovision.vercel.app` 轉址到正式網域；Resend 也一起換（見 DEPLOY.md「之後」）。
   - 程式的標準網址、sitemap 會自動跟著正式網域走（用的是 `VERCEL_PROJECT_PRODUCTION_URL`），重新部署即可。
2. **建立或認領 Google 商家檔案**（<https://business.google.com>）：
   - 類別：Photographer／Portrait studio；名稱 **Jcphotovision**（和網站一字不差）。
   - **目前還沒有檔案**（2026-12-20）。工作室是租用的，房東已同意公開地址。Google 看的不是產權，而是有沒有固定招牌、客人會不會到現場：
     - **沒有固定招牌**（牆面、門或窗上的 Jcphotovision）→ 建成「服務範圍型商家」：隱藏地址，服務範圍填 Tallahassee、Quincy、Havana、Woodville。
     - **有固定招牌，而且在那裡接待客人** → 可以顯示地址 3048 W Tharpe St, Tallahassee, FL 32303，再加服務範圍（Google 稱為 hybrid）。
     - **決定（2026-12-20）**：擁有者說可以裝招牌，所以走「顯示地址＋服務範圍」。紙板不建議：Google 要求店名印在固定的物件上（招牌、牆面或窗戶），沒有提到紙板或臨時招牌；用門窗貼字或釘上的小招牌比較保險。
     - 步驟：裝好招牌 → <https://business.google.com/add> 用工作室的 Google 帳號建立 → 照畫面填資料 → 手機錄影驗證（審核最多 5 個工作天；之後最多 30 天才會穩定出現在搜尋結果）。
     - 一個商家只能有一個檔案；之後裝了招牌，改原本的檔案就好，不要另外建一個。
     - 只接受預約的商家，Google 說不要填營業時間。
     - 驗證方式由 Google 決定，常見的是手機錄影，要拍到街道、器材和工作情形；有顯示地址的還要拍到招牌。
     - 規定：[商家檔案準則](https://support.google.com/business/answer/3038177?hl=en)、[服務範圍](https://support.google.com/business/answer/9157481?hl=en)、[資格](https://support.google.com/business/answer/13763036?hl=en)、[錄影驗證](https://support.google.com/business/answer/14271705?hl=en)、[建立檔案](https://support.google.com/business/answer/2911778?hl=en)
   - 填電話 +1 (850) 559-5972、網站、預約連結、服務與價格；上傳 10 張以上作品照。
3. **Google Search Console** 和 **Bing Webmaster Tools** 驗證網站（Bing 可以直接從 Search Console 匯入）。Bing 免費、幾分鐘就好，一起做。
4. **決定 AI 爬蟲政策**（見第 5 節）：要不要讓 AI 公司拿網站內容和照片「訓練模型」。只允許「搜尋用」的爬蟲也可以。
5. **提供資料**（內容階段會用到，不能由 agent 編造）：
   - 攝影師的名字、簡介、經歷、拍攝風格；一張本人照片。
   - 工作室地址或服務範圍；常拍的地點（例如 FSU 校園哪些地方、Lake Ella、Cascades Park……以實際拍過的為準）。
   - 真實客戶評論（取得同意，可以只用名字縮寫）。
   - 交件時間、照片張數、天氣不佳怎麼辦等常見問題的真實答案。

## 3. 第 1 階段：技術 SEO（🤖，1–7 已完成；8、9 待做）

`robots.txt` 目前允許所有爬蟲（和之前沒有 `robots.txt` 時一樣）；要不要擋 AI 訓練用的爬蟲，等擁有者決定（第 5 節）。

1. `robots.txt`（`src/app/robots.ts`）：允許搜尋引擎、指向 sitemap、擋掉 `/admin`、`/book/confirmation`、`/offer`、`/checkout`；照第 0 階段的決定處理 AI 爬蟲。
2. `sitemap.xml`（`src/app/sitemap.ts`）：首頁、服務列表、8 個服務頁、作品集與 7 個作品集分類、關於、聯絡、預約；從資料庫產生，後台新增服務或作品集時自動更新。
3. 每頁加標準網址（canonical）；預覽部署本來就不會被索引（Vercel 會加 `noindex`）。
4. 標題與描述改寫，加入地名和服務：例如首頁「Tallahassee Portrait Photographer — Jcphotovision」，作品集、關於、聯絡各有自己的描述。
5. 分享預覽圖：全站預設一張（首頁大圖），服務頁和作品集分類用自己的封面；Twitter／X 改成大圖卡片。
6. 結構化資料（JSON-LD）：
   - 全站：`ProfessionalService`（名稱、網址、電話、Email、服務範圍 Tallahassee, FL、營業時間（從後台設定讀）、價格區間、Instagram）。
   - 服務頁：`Service` + 各方案的 `Offer`（價格、美元）；麵包屑 `BreadcrumbList`。
   - 服務頁的常見問題：`FAQPage`（Google 現在幾乎不顯示 FAQ 的搜尋特效，但 AI 會讀這些問答）。
   - 照片：作者、版權資訊（Google 圖片搜尋會顯示「授權」資訊）。
7. 首頁大圖補上描述性的 alt 文字；首頁 H1 帶入「Tallahassee portrait photographer」（設計不變，可以讓上方的小字成為 H1 的一部分）。
8. 速度（2026-12-20 用 PageSpeed Insights 量正式站，手機版效能分數）：首頁 100、節慶照 98、家庭照 97、作品集 96、畢業照 88；量過的電腦版（首頁、畢業照、家庭照）都是 100。
   - 畢業照頁的主圖要 4.0 秒才出現，因為標題和主圖包在 `Reveal` 裡，要等 JavaScript 載入才淡入。已改 `src/components/site/occasion-page.tsx`（三個主力頁共用）：主圖直接顯示並用 `preload` 加 `fetchPriority="high"`，標題改用純 CSS 淡入。本機 Lighthouse 手機版：畢業照 81–84 → 92–98 分，最大內容 4.6–5.1 → 2.3–2.9 秒。**部署後要再量一次正式站。**
   - 同樣的問題也在關於頁、服務頁、服務列表和作品集修好了。本機 Lighthouse 手機版：關於 98 → 99、服務列表 92–93 → 99、作品集 92–94 → 100、畢業照棚拍服務頁維持 98–99（主圖原本就沒包動畫，改的是標題）；電腦版四頁都是 100。
   - 規則：畫面最上方第一眼看到的標題和主圖不要包 `Reveal`，標題用 `animate-fade-up`，清單的第一排用 `<Reveal eager>`；第一張照片加 `fetchPriority="high"`（Next.js 16 的 `priority` 已淘汰，也不會設定優先順序）。聯絡頁、詢問頁（`/request`）和單一作品集頁的標題還包著 `Reveal`，還沒改。
   - 首頁的 SEO 分數 92：8 個連結文字都是「Learn more」，要改成看得出服務名稱的文字，還沒改。
   - 冷啟動：開始測試時首頁第一次回應 2.6 秒，之後約 0.2–0.3 秒；刻意閒置 6.5 分鐘後再測是 0.32 秒，沒有重現。公開頁面目前每次都查資料庫、沒有快取；要不要改成快取，等多量幾次再決定。
9. 上線後在 Search Console、Bing 提交 sitemap。

## 4. 第 2 階段：內容（👤 提供資料，🤖 撰寫與排版；效果最大）

> 每一頁要寫什麼、先寫哪個、交稿時間、可以直接交給攝影師回答的英文問題：見 [CONTENT.md](CONTENT.md)。

1. **服務頁擴寫成在地落地頁**，每頁 500–800 字：適合誰、包含什麼、價格與時長、在哪裡拍（Tallahassee 實際地點）、怎麼準備、穿什麼、多久交件、這個服務的常見問題。
2. **畢業照是最大的在地機會**：Tallahassee 有 FSU、FAMU、TCC，每年春季（4–5 月）和秋季（11–12 月）兩波畢業潮，學生會在 2–3 個月前開始搜尋「FSU graduation photographer」「FAMU grad pictures」。
   - 春季 2027 畢業季的頁面最好在 **2027 年 2 月前**上線並被索引。
   - 只寫實際拍過、可以拍的校園地點，不編造。
3. **關於頁**：攝影師的真名、照片、故事、經歷。這是 Google 判斷可信度、AI 判斷「這個工作室是誰」的核心。
4. **常見問題（FAQ）**：價格、訂金、交件時間、照片張數、可不可以帶寵物、雨天改期、需要多早預約……用一兩句直接回答。AI 最喜歡引用這種「問題 → 直接答案」的段落。
5. **作品集分類**：每個分類加一段說明文字；照片的 alt 寫出實際內容與地點（只寫真的）。
6. **客戶評論**：網站放真實評論（文字 AI 讀得到）；注意 Google 不會為商家自己網站上的評論顯示星等，星等要靠 Google 商家檔案。
7. （之後）**指南文章**：例如「Tallahassee 畢業照最佳拍攝地點」「大頭照穿搭建議」「生日寫真怎麼準備」。這類文章最常被 AI 引用，也最容易被其他網站連結。

## 5. GEO：讓 AI 搜尋提到我們

AI 搜尋回答「Tallahassee 推薦的人像攝影師」時，會綜合：搜尋索引裡的網頁、商家名錄與評論、在地推薦文章、社群資料。**各家看的來源不同**（2026-12-20 查證）：

| AI | 主要來源 | 對應要做的事 |
|---|---|---|
| ChatGPT | **Yelp**（80% 的在地回答引用它）、商家自己的網站；幾乎不用 Google 商家檔案。2026 年 11 月起有自己的商家檔案 Business Hub（測試版） | 在 [Business Hub](https://chatgpt.com/business-hub) 認領檔案、建立 Yelp 商家頁、讓網站允許 `OAI-SearchBot`（已允許） |
| Google AI 模式、AI Overviews | **Google 商家檔案** | 建立商家檔案、累積 Google 評論 |

- 所以 Google 商家檔案**不是** ChatGPT 找到我們的必要條件，但對 Google 搜尋、地圖和 Google 的 AI 很重要。
- 來源：[BrightLocal 研究](https://www.brightlocal.com/resources/ai-directory-sources/)（美、英、澳 1,355 個商家地點，沒有單獨列出攝影業）、[BrightLocal 在地 AI 能見度研究](https://www.brightlocal.com/research/local-ai-visibility-study/)、[OpenAI 說明](https://help.openai.com/en/articles/9237897-chatgpt-search)（允許爬蟲只是有資格出現，不保證）。

**實測基準（2026-12-20，Google AI 模式，各問一次；同一題每次答案會不同）**：

| 問題 | 結果 |
|---|---|
| FSU 畢業照攝影師 | **有提到**，列在「其他選擇」。資料來自 Booksy，名字是多一個 s 的「JCPhotovisions」，沒有評分，連到 Booksy 而不是官網 |
| 家庭照與節慶照攝影師 | 沒有提到。列出的攝影師都有 Google 商家檔案和評論（23 到 275 則） |
| jcphotovision（一般搜尋的 AI 摘要） | 有完整介紹，但營業時間用 PrenotaPro 的（和官網不同），價格用 Instagram 的（和官網相同） |

- 官網本身沒有問題：用 9 種 AI 和搜尋爬蟲的名稱測試，首頁、畢業照頁、關於頁都回 200 而且讀得到文字。差距在**第三方檔案和評論**。
- ChatGPT 還沒實測（要登入）。
- **Business Hub（2026-12-20 建立草稿）**：用工作室的 Google 帳號登入 ChatGPT，擁有者已同意商家條款。
  - 已完成：類別「攝影工作室」、互動方式勾「實體店面」和「透過服務」、300 字元以內的英文介紹、網站網域驗證（🤖 在 Vercel 加了 `openai-business-profile` TXT 記錄）。地址、電話、Email、營業時間和照片是它從官網讀到的，前四項已核對和官網一致。
  - 還沒做：👤 電話驗證碼（簡訊、WhatsApp 或語音），之後的步驟還沒看到；可能要 Persona 身分驗證，由擁有者或 Jasmine 自己做。送出後由 OpenAI 審核，用 Email 通知。
  - 核准後要檢查：照片選得合不合適、自動客服（商家智慧體）有沒有被自動開啟、營業時間改了要同步。見 [OpenAI 說明](https://help.openai.com/en/articles/20001635-setting-up-your-business-on-chatgpt)。
- 其他已存在的檔案：Booksy（名字要改成 Jcphotovision）、PrenotaPro、Pixieset（jcphotovision.mypixieset.com）、Linktree、Fash（Jcphotography）。都要統一資料並連到官網。

具體做法：

1. **先被索引**：第 1 階段的 sitemap、Search Console、Bing Webmaster Tools。OpenAI 沒有公開 ChatGPT 用多少 Bing 的資料，但提交 Bing 免費又快；Google AI 模式／AI Overviews 用 Google 的索引；Perplexity 有自己的爬蟲。
2. **AI 爬蟲政策**（`robots.txt`）：
   - 「搜尋／引用用」的爬蟲（例如 OpenAI 的 `OAI-SearchBot`、`ChatGPT-User`，Perplexity 的 `PerplexityBot`，Anthropic 的 `Claude-SearchBot`、`Claude-User`）建議**允許**，否則 AI 搜尋不會引用網站。
   - 「訓練模型用」的爬蟲（例如 `GPTBot`、`ClaudeBot`、`Google-Extended`、`CCBot`）可以擋：擋掉不影響 Google 搜尋排名，也能保護攝影師的作品不被拿去訓練。**由擁有者決定。**
   - 實作時再對照各家最新的爬蟲名稱。
3. **事實寫成文字，而且到處一致**：名稱（Jcphotovision，沒有 s）、電話、城市、服務、價格，在網站、Google 商家檔案、Instagram、Booksy、Yelp、Facebook、Apple 商家（Apple Business Connect）、Bing Places 都要一模一樣。結構化資料裡用 `sameAs` 把這些帳號連起來。
4. **可以被引用的內容**：清楚的服務說明、價格、FAQ、在地地點（第 2 階段）。寫在 HTML 文字裡，不要只放在圖片上。
5. **別人在講你**：評論（Google 的 AI 看 Google 評論，ChatGPT 看 Yelp；注意 Yelp 不鼓勵主動請客人留評論）、在地合作夥伴（化妝師、場地、花店）互相連結、FSU／FAMU 學生社團、Tallahassee 在地部落格與「best photographers」名單。
6. `llms.txt`：成本低可以加，但目前主要 AI 搜尋不太依賴它，優先度低。

## 6. 第 3 階段：持續經營（👤 為主）

- **每位客戶交件後請他留 Google 評論**。🤖 可以在交件或完成預約的 Email 加上評論連結。
- Google 商家檔案每週或每兩週發一則貼文、上傳新作品。
- Instagram 簡介放網站連結，貼文標記地點（Tallahassee、FSU 等）。
- 畢業季前一兩個月更新畢業照頁面與作品。

## 7. 怎麼衡量

- **Google Search Console**：哪些搜尋字帶來曝光與點擊（例如含「tallahassee」「photographer」「graduation」的字）。
- **Google 商家檔案**：來電、路線、網站點擊。
- **AI 搜尋**：每月用同一組問題問 ChatGPT、Perplexity、Google AI 模式（例如「Tallahassee graduation photographer」「portrait photographer in Tallahassee FL」），記錄有沒有提到 Jcphotovision。
- **網站流量來源**：可以開 Vercel Web Analytics（Hobby 有免費額度），看 `chatgpt.com`、`perplexity.ai`、Google 帶來的訪客。
- **預約**：後台看預約數有沒有增加。

一般來說，技術修正幾週內就會被重新抓取；排名與 AI 引用要 3–6 個月才看得出趨勢，在地排名主要取決於 Google 商家檔案和評論。

## 8. 建議順序

| 順序 | 誰 | 內容 |
|---|---|---|
| 1 | 👤 | 買網域、建立 Google 商家檔案、決定 AI 爬蟲政策 |
| 2 | 🤖 | 第 1 階段技術 SEO（可以和 1 同時做） |
| 3 | 👤 | Search Console、Bing Webmaster Tools 驗證並提交 sitemap ✅（2026-12-20） |
| 4 | 👤→🤖 | 提供攝影師資料、地點、評論 → 擴寫關於頁、服務頁、FAQ |
| 5 | 🤖 | ✅ 畢業照、家庭照、節慶照頁面第一版（2026-12-20）；已加上 Cascades Park、Tom Brown Park |
| 6 | 👤 | 持續累積評論、經營商家檔案與 Instagram；每月檢查成效 |
