# 網站內容：給 AI 作答的提示

> 每一頁一份英文提示，複製貼到 ChatGPT、Claude 或 Gemini。提示會讓 AI **先訪問攝影師、只用攝影師的回答來寫**，不會自己編造地點、價格、經歷或評論；最後輸出固定格式，方便 agent 直接做成網頁。
> 要寫什麼、為什麼這樣排，見 [CONTENT.md](CONTENT.md)。可以分享給攝影師的網頁版（有複製按鈕）連結記在 [HANDOFF.md](HANDOFF.md)。

## 怎麼用

1. 每一頁開一個新對話。
2. 先做「Studio basics」，留著它的結果；之後每份提示裡寫著 `[paste here]` 的地方，把它貼進去。
3. 複製提示、貼上，回答 AI 的問題。簡短回答、語音輸入都可以。
4. 檢查 AI 最後列出的「Facts I confirmed」，每一條都必須是真的。
5. 把結果從「Facts I confirmed」到最後整段交給網站負責人；agent 會做成網頁、加上結構化資料和照片說明。
6. **客戶評論不能用 AI 寫**：必須是客戶自己的話，並取得同意。

## 第一批：2027-01-15 前

畢業照頁面要在 2 月前上線，春季畢業生那時開始搜尋。

### Studio basics

- 頁面：Fact sheet (not published as is)　長度：Facts only
- 先做這一份：工作室的基本資料，之後貼進其他每一份提示，讓全站寫法一致；也會用在 Google 商家檔案和搜尋引擎資料。

```text
I'm the photographer behind Jcphotovision, a portrait photography studio in Tallahassee, Florida. My website is https://jcphotovision.com. Please help me put together a short fact sheet about my studio. It isn't published as it is: my website team uses it for the website, my Google Business Profile and search engines, and I'll paste it into other chats so every page says the same thing.

How we'll work
1. Interview me. Ask the questions below two or three at a time and wait for my answers. If an answer is vague, ask one follow-up for specifics.
2. Use only what I tell you. Never guess or fill in anything yourself. If I don't know, write [TO CONFIRM: what's missing].
3. When we're done, fill in the format under "Output" exactly. Then ask me whether anything is wrong, and fix it.

What the website says now (confirm or correct each line)
- Business name: Jcphotovision
- Phone: +1 (850) 559-5972
- Email: jcphotovision02@gmail.com
- Instagram: @jcphotovision
- Location: Tallahassee, Florida
- Hours clients can book: Tuesday to Friday 10 am–7 pm, Saturday and Sunday 8 am–6 pm, closed Monday
- Deposit: $50 to secure a booking; the balance is due on or before the session date, by card, bank transfer or in person
- Rescheduling: once at no cost with at least 72 hours' notice; outdoor sessions move free of charge for bad weather

Questions
1. What name should the website show for you, the photographer? Or would you rather not show a name?
2. Do clients come to a studio? If yes, what's the street address, and may it be shown publicly? If not, where do sessions usually happen?
3. Which cities and areas do you serve? Do you travel farther, and is there a travel fee?
4. Are the booking hours above right?
5. Which languages can you work in with clients?
6. Since what year have you photographed people professionally?
7. How do clients receive their photos (online gallery, download, prints), and how long does it usually take?
8. How far ahead do clients usually need to book? Which months are busiest?
9. Links to your other profiles: Booksy, Facebook, TikTok, Google Business Profile, Yelp or others.
10. Are the deposit, payment and rescheduling lines above right?

Output (in Markdown)
## Studio facts
- Business name:
- Photographer name (or "not shown"):
- Studio address (or "no public address"):
- Where sessions happen:
- Areas served:
- Travel fee:
- Booking hours:
- Phone:
- Email:
- Languages:
- Photographing professionally since:
- Photo delivery (how, and how long it takes):
- How far ahead to book; busiest months:
- Deposit and payment:
- Rescheduling and weather:
- Profiles (one link per line):
## To confirm
- Every [TO CONFIRM] item, or "None".
```

### Home page introduction

- 頁面：/　長度：150–250 words
- 首頁大圖下方的一段介紹：誰、在哪裡、拍什麼、怎麼預約。

```text
I'm the photographer behind Jcphotovision, a portrait photography studio in Tallahassee, Florida. My website is https://jcphotovision.com. Please help me write the text for one page of it: the introduction on my home page.

My studio facts (if I made a "Studio basics" sheet, I've pasted it here; otherwise this stays empty):
[paste here]

How we'll work
1. Interview me first. Ask me the questions under "Questions" two or three at a time, and wait for my answers. If an answer is vague, ask one follow-up for specifics: a number, a place name, an example.
2. Use only facts I give you or that are in my studio facts. Never invent places, prices, numbers, years, credentials, awards, client stories or reviews. If I skip something or don't know, leave it out or write [TO CONFIRM: what's missing].
3. Once every question is answered, write the result exactly in the format under "Output". Then ask me whether anything is wrong, and fix it.

How to write
- US English, first person ("I", "my"); warm, confident and plain.
- Open every section with the direct answer, then the details.
- Be specific: what's included, how long, how many photos, where. Avoid generic lines such as "capture memories that last a lifetime" or "tell your story".
- Name Tallahassee and the real places I mention where they fit naturally. Never repeat keywords for their own sake.
- The studio name is always "Jcphotovision" (capital J, no "s").
- Length of the page draft: 150–250 words for the introduction.

About this page
The home page opens with a large photo and the line "Portraits that feel like you." Below it, this short introduction tells visitors and search engines who I am, where I work, what I photograph and how to book.

Questions
1. In two or three sentences: who are you, where are you based, and what do you photograph?
2. Who are your typical clients?
3. How would you describe your style? What do clients say they like most about working with you?
4. Which areas do you serve besides Tallahassee?
5. What should someone do first if they're interested: book online, ask a question, or request a quote?

Output (in Markdown)
## Facts I confirmed
- One fact per line, only things I said: prices, durations, places, numbers, policies.
## Search listing
- Title (under 60 characters, includes "Tallahassee"):
- Description (under 155 characters):
## Page draft
### Headline (under 10 words; may include "Tallahassee")
### Introduction (150–250 words)
### Three highlights (one short line each)
## To confirm
- Every [TO CONFIRM] item, or "None".
```

### About page

- 頁面：/about　長度：300–600 words
- 最重要的一頁：攝影師是誰、經歷、風格、拍攝流程。現在連名字都沒有。

```text
I'm the photographer behind Jcphotovision, a portrait photography studio in Tallahassee, Florida. My website is https://jcphotovision.com. Please help me write the text for one page of it: my About page.

My studio facts (if I made a "Studio basics" sheet, I've pasted it here; otherwise this stays empty):
[paste here]

How we'll work
1. Interview me first. Ask me the questions under "Questions" two or three at a time, and wait for my answers. If an answer is vague, ask one follow-up for specifics: a number, a place name, an example.
2. Use only facts I give you or that are in my studio facts. Never invent places, prices, numbers, years, credentials, awards, client stories or reviews. If I skip something or don't know, leave it out or write [TO CONFIRM: what's missing].
3. Once every question is answered, write the result exactly in the format under "Output". Then ask me whether anything is wrong, and fix it.

How to write
- US English, first person ("I", "my"); warm, confident and plain.
- Open every section with the direct answer, then the details.
- Be specific: what's included, how long, how many photos, where. Avoid generic lines such as "capture memories that last a lifetime" or "tell your story".
- Name Tallahassee and the real places I mention where they fit naturally. Never repeat keywords for their own sake.
- The studio name is always "Jcphotovision" (capital J, no "s").
- Length of the page draft: 300–600 words for the main text.

About this page
Right now the About page is titled "Behind the lens." and doesn't say who I am. Search engines and AI assistants look for who the photographer is and what experience they have, so this page matters a lot.

Questions
1. What's your name, and how would you like clients to address you?
2. How long have you been photographing people, and how did you start?
3. Which sessions do you love most, and why?
4. How would you describe your style in three words? What makes your photos different from other photographers in Tallahassee?
5. What is a session with you like, from the first message to the gallery delivery?
6. Where in Tallahassee are you based? Which nearby towns or areas do you travel to?
7. Any training, awards, publications or notable clients you can mention?
8. What would clients enjoy knowing about you outside photography?
9. Is there a photo of you that we can use on this page?

Output (in Markdown)
## Facts I confirmed
- One fact per line, only things I said: prices, durations, places, numbers, policies.
## Search listing
- Title (under 60 characters, includes "Tallahassee"):
- Description (under 155 characters):
## Page draft
### Page heading
### Main text (300–600 words, with 2–4 short subheadings)
### Short bio (about 50 words, reusable on Google and Instagram)
### Photo of me (describe the photo I'll send, or "none yet")
## To confirm
- Every [TO CONFIRM] item, or "None".
```

### Frequently asked questions

- 頁面：/services (Sessions & Pricing)　長度：15–25 questions
- 常見問題：每題 1–3 句、第一句直接回答。AI 搜尋最常引用這種格式。

```text
I'm the photographer behind Jcphotovision, a portrait photography studio in Tallahassee, Florida. My website is https://jcphotovision.com. Please help me write the text for one page of it: the frequently asked questions on my Sessions & Pricing page.

My studio facts (if I made a "Studio basics" sheet, I've pasted it here; otherwise this stays empty):
[paste here]

How we'll work
1. Interview me first. Ask me the questions under "Questions" two or three at a time, and wait for my answers. If an answer is vague, ask one follow-up for specifics: a number, a place name, an example.
2. Use only facts I give you or that are in my studio facts. Never invent places, prices, numbers, years, credentials, awards, client stories or reviews. If I skip something or don't know, leave it out or write [TO CONFIRM: what's missing].
3. Once every question is answered, write the result exactly in the format under "Output". Then ask me whether anything is wrong, and fix it.

How to write
- US English, first person ("I", "my"); warm, confident and plain.
- Open every section with the direct answer, then the details.
- Be specific: what's included, how long, how many photos, where. Avoid generic lines such as "capture memories that last a lifetime" or "tell your story".
- Name Tallahassee and the real places I mention where they fit naturally. Never repeat keywords for their own sake.
- The studio name is always "Jcphotovision" (capital J, no "s").
- Length of the page draft: 15–25 questions, each answered in 1–3 sentences.

About this page
Clients and AI assistants look for direct answers to practical questions. Each answer's first sentence must answer the question on its own. Go through the questions group by group.

What the website says now (confirm or correct each line)
- How does booking work? Choose a session and package, add any extras, pick an available date and time, sign the session agreement online and pay a deposit to secure your spot. Some sessions are confirmed personally: for those you send a request first and pay the deposit once it's approved.
- When is the remaining balance due? On or before your session date, by card, bank transfer or in person.
- Can I reschedule? Yes, once at no cost with at least 72 hours' notice, subject to availability. Outdoor sessions are rescheduled free of charge in case of bad weather.
- Don't see exactly what you need? Get in touch: weddings, events and creative projects can be quoted individually.
- Add-ons listed on the website (are these real offers and prices?): Hair & Makeup Artist $180; Extra Hour $250 per hour; Additional Look $80 per look; Extra Retouched Images $25 per image; Rush Delivery (gallery in 72 hours) $200; Fine Art Print Set (five 8×10 archival prints, boxed) $220.

Questions
Answer the ones that apply, skip the rest, and add any question clients often ask you.
Booking & payment
1. How far in advance should I book?
2. How much is the deposit, and is it refundable?
3. What payment methods do you accept?
4. Do you offer gift cards or mini sessions?
Before the session
5. What should I wear? Can I bring more than one outfit?
6. Do you offer hair and makeup?
7. Can I bring my partner, kids or pets?
8. Where will we shoot? Do you have a studio?
9. Do you travel outside Tallahassee? Is there a travel fee?
On the day
10. How long does a session take?
11. What happens if it rains or I need to reschedule?
12. I'm awkward in front of the camera. Will you guide me?
Photos & delivery
13. How many photos will I receive?
14. How long until I get my photos?
15. How do I receive them, and can I print them?
16. Do you retouch the photos? Can I ask for changes?
17. Can I buy extra photos or prints?
18. Can I post the photos on social media?

Output (in Markdown)
## Facts I confirmed
- One fact per line, only things I said: prices, durations, places, numbers, policies.
## Search listing
- Title (under 60 characters, includes "Tallahassee"):
- Description (under 155 characters):
## Page draft
### Booking & payment
**Question?**
Answer.
### Before the session
### On the day
### Photos & delivery
### Add-ons (name, price, one line each, as I confirmed them)
## To confirm
- Every [TO CONFIRM] item, or "None".
```

### Graduation — Outdoor Sessions

- 頁面：/services/graduation-outdoor-sessions　長度：600–900 words
- 畢業照是最大的在地機會：春季畢業生 2–3 個月前就開始搜尋，2 月前要上線。

```text
I'm the photographer behind Jcphotovision, a portrait photography studio in Tallahassee, Florida. My website is https://jcphotovision.com. Please help me write the text for one page of it: the "Graduation — Outdoor Sessions" session page.

My studio facts (if I made a "Studio basics" sheet, I've pasted it here; otherwise this stays empty):
[paste here]

How we'll work
1. Interview me first. Ask me the questions under "Questions" two or three at a time, and wait for my answers. If an answer is vague, ask one follow-up for specifics: a number, a place name, an example.
2. Use only facts I give you or that are in my studio facts. Never invent places, prices, numbers, years, credentials, awards, client stories or reviews. If I skip something or don't know, leave it out or write [TO CONFIRM: what's missing].
3. Once every question is answered, write the result exactly in the format under "Output". Then ask me whether anything is wrong, and fix it.

How to write
- US English, first person ("I", "my"); warm, confident and plain.
- Open every section with the direct answer, then the details.
- Be specific: what's included, how long, how many photos, where. Avoid generic lines such as "capture memories that last a lifetime" or "tell your story".
- Name Tallahassee and the real places I mention where they fit naturally. Never repeat keywords for their own sake.
- The studio name is always "Jcphotovision" (capital J, no "s").
- Length of the page draft: 600–900 words.

About this page
This page describes one of my sessions: Graduation — Outdoor Sessions. People may find it by searching for phrases like "FSU graduation photographer", "FAMU graduation pictures", "TCC graduation photos", "graduation photographer Tallahassee", "cap and gown photos Tallahassee", "senior pictures Tallahassee". It should help them decide whether this session is right for them, and book it. Students start searching two to three months before graduation, so this page must be ready before spring graduation season.

What the website says now (confirm or correct each line)
- Tagline: Graduation portraits on location
- Description: Graduation portraits photographed outdoors, on campus or at a location of your choice.
- Packages: Bronze Package: $100, 30 minutes; Silver Package: $175, 1 hour; Golden Package: $275, 2 hours
- Add-ons offered on the website: hair & makeup artist, extra hour, additional look, extra retouched images, rush delivery, fine art print set

Questions
1. Who is this session for? Give two or three typical examples of clients.
2. What happens during the session, step by step?
3. What exactly is included in each package: time, outfits or looks, locations or backdrops, and how many edited photos?
4. Where does it take place? Name the real places you use.
5. How should clients prepare, and what should they wear or bring?
6. How long until they receive their photos, and how?
7. What are the three to five questions clients ask you most about this session? How do you answer them?
8. Which schools do you photograph graduates from (FSU, FAMU, TCC, high schools)?
9. Which campus spots and other locations do you use? Which are your favorites, and why?
10. When should students book for spring graduation, and for fall? When do your dates usually fill up?
11. What time of day do you shoot, and how many outfits can they bring?
12. What should they bring: cap, gown, stole, cords, sash, diploma cover, balloons, champagne?
13. Can friends, family or partners join? Do you do group graduation sessions?
14. Will the photos arrive in time for announcements and graduation parties?
15. What happens if it rains on the day?
16. Any tips about crowds, parking or campus rules near commencement?
17. What's the difference between this outdoor session and the studio graduation session, and who is each one for?

Output (in Markdown)
## Facts I confirmed
- One fact per line, only things I said: prices, durations, places, numbers, policies.
## Search listing
- Title (under 60 characters, includes "Tallahassee"):
- Description (under 155 characters):
## Page draft
### Intro (60–100 words: who it's for, where, and the starting price)
### Who it's for
### What's included (one short paragraph per package, with its price and time)
### Where we shoot
### How to prepare
### After the session (how and when the photos arrive)
### Questions about Graduation — Outdoor Sessions (3–6 questions, each answered in 1–3 sentences)
## To confirm
- Every [TO CONFIRM] item, or "None".
```

### Graduation — Studio Sessions

- 頁面：/services/graduation-studio-sessions　長度：600–900 words
- 畢業照是最大的在地機會：春季畢業生 2–3 個月前就開始搜尋，2 月前要上線。

```text
I'm the photographer behind Jcphotovision, a portrait photography studio in Tallahassee, Florida. My website is https://jcphotovision.com. Please help me write the text for one page of it: the "Graduation — Studio Sessions" session page.

My studio facts (if I made a "Studio basics" sheet, I've pasted it here; otherwise this stays empty):
[paste here]

How we'll work
1. Interview me first. Ask me the questions under "Questions" two or three at a time, and wait for my answers. If an answer is vague, ask one follow-up for specifics: a number, a place name, an example.
2. Use only facts I give you or that are in my studio facts. Never invent places, prices, numbers, years, credentials, awards, client stories or reviews. If I skip something or don't know, leave it out or write [TO CONFIRM: what's missing].
3. Once every question is answered, write the result exactly in the format under "Output". Then ask me whether anything is wrong, and fix it.

How to write
- US English, first person ("I", "my"); warm, confident and plain.
- Open every section with the direct answer, then the details.
- Be specific: what's included, how long, how many photos, where. Avoid generic lines such as "capture memories that last a lifetime" or "tell your story".
- Name Tallahassee and the real places I mention where they fit naturally. Never repeat keywords for their own sake.
- The studio name is always "Jcphotovision" (capital J, no "s").
- Length of the page draft: 600–900 words.

About this page
This page describes one of my sessions: Graduation — Studio Sessions. People may find it by searching for phrases like "graduation photos Tallahassee", "cap and gown studio photoshoot", "graduation pictures Tallahassee", "senior portraits Tallahassee". It should help them decide whether this session is right for them, and book it. Students start searching two to three months before graduation, so this page must be ready before spring graduation season.

What the website says now (confirm or correct each line)
- Tagline: Graduation portraits in the studio
- Description: Graduation portraits photographed in the studio.
- Packages: Bronze Package: $125, 50 minutes; Silver Package: $225, 2 hours; Golden Package: $325, 3 hours
- Add-ons offered on the website: hair & makeup artist, extra hour, additional look, extra retouched images, rush delivery, fine art print set

Questions
1. Who is this session for? Give two or three typical examples of clients.
2. What happens during the session, step by step?
3. What exactly is included in each package: time, outfits or looks, locations or backdrops, and how many edited photos?
4. Where does it take place? Name the real places you use.
5. How should clients prepare, and what should they wear or bring?
6. How long until they receive their photos, and how?
7. What are the three to five questions clients ask you most about this session? How do you answer them?
8. What backdrops, sets and props do you have for graduation portraits?
9. Who chooses the studio over an outdoor session, and why (weather, privacy, a particular look)?
10. Can they bring their own cap, gown, stole, cords and props? Can family or friends join?
11. When should students book for spring graduation, and for fall?
12. Will the photos arrive in time for announcements and graduation parties?
13. What's the difference between this studio session and the outdoor graduation session, and who is each one for?

Output (in Markdown)
## Facts I confirmed
- One fact per line, only things I said: prices, durations, places, numbers, policies.
## Search listing
- Title (under 60 characters, includes "Tallahassee"):
- Description (under 155 characters):
## Page draft
### Intro (60–100 words: who it's for, where, and the starting price)
### Who it's for
### What's included (one short paragraph per package, with its price and time)
### Where we shoot
### How to prepare
### After the session (how and when the photos arrive)
### Questions about Graduation — Studio Sessions (3–6 questions, each answered in 1–3 sentences)
## To confirm
- Every [TO CONFIRM] item, or "None".
```

## 第二批：2027-03-31 前

其他服務頁和作品集。

### Studio Sessions

- 頁面：/services/studio-sessions　長度：500–800 words
- 服務頁：適合誰、包含什麼、在哪裡拍、怎麼準備、常見問題。

```text
I'm the photographer behind Jcphotovision, a portrait photography studio in Tallahassee, Florida. My website is https://jcphotovision.com. Please help me write the text for one page of it: the "Studio Sessions" session page.

My studio facts (if I made a "Studio basics" sheet, I've pasted it here; otherwise this stays empty):
[paste here]

How we'll work
1. Interview me first. Ask me the questions under "Questions" two or three at a time, and wait for my answers. If an answer is vague, ask one follow-up for specifics: a number, a place name, an example.
2. Use only facts I give you or that are in my studio facts. Never invent places, prices, numbers, years, credentials, awards, client stories or reviews. If I skip something or don't know, leave it out or write [TO CONFIRM: what's missing].
3. Once every question is answered, write the result exactly in the format under "Output". Then ask me whether anything is wrong, and fix it.

How to write
- US English, first person ("I", "my"); warm, confident and plain.
- Open every section with the direct answer, then the details.
- Be specific: what's included, how long, how many photos, where. Avoid generic lines such as "capture memories that last a lifetime" or "tell your story".
- Name Tallahassee and the real places I mention where they fit naturally. Never repeat keywords for their own sake.
- The studio name is always "Jcphotovision" (capital J, no "s").
- Length of the page draft: 500–800 words.

About this page
This page describes one of my sessions: Studio Sessions. People may find it by searching for phrases like "photo studio Tallahassee", "studio photoshoot Tallahassee", "birthday photoshoot Tallahassee", "maternity photos Tallahassee", "family portraits Tallahassee". It should help them decide whether this session is right for them, and book it.

What the website says now (confirm or correct each line)
- Tagline: Portraits in the studio
- Description: Suitable for birthdays, holidays, family, maternity, couples, and individual portraits.
- Packages: Bronze Package: $150, 50 minutes; Silver Package: $250, 2 hours; Golden Package: $350, 3 hours
- Add-ons offered on the website: hair & makeup artist, extra hour, additional look, extra retouched images, rush delivery, fine art print set

Questions
1. Who is this session for? Give two or three typical examples of clients.
2. What happens during the session, step by step?
3. What exactly is included in each package: time, outfits or looks, locations or backdrops, and how many edited photos?
4. Where does it take place? Name the real places you use.
5. How should clients prepare, and what should they wear or bring?
6. How long until they receive their photos, and how?
7. What are the three to five questions clients ask you most about this session? How do you answer them?
8. Where is the studio, and what is it like: backdrops, sets, light, a place to change?
9. Which occasions do you photograph most in the studio: birthdays, holidays, family, maternity, couples?
10. Do you offer hair and makeup, or work with an artist?
11. Can clients bring children, pets or their own props?

Output (in Markdown)
## Facts I confirmed
- One fact per line, only things I said: prices, durations, places, numbers, policies.
## Search listing
- Title (under 60 characters, includes "Tallahassee"):
- Description (under 155 characters):
## Page draft
### Intro (60–100 words: who it's for, where, and the starting price)
### Who it's for
### What's included (one short paragraph per package, with its price and time)
### Where we shoot
### How to prepare
### After the session (how and when the photos arrive)
### Questions about Studio Sessions (3–6 questions, each answered in 1–3 sentences)
## To confirm
- Every [TO CONFIRM] item, or "None".
```

### Outdoor Sessions

- 頁面：/services/outdoor-sessions　長度：500–800 words
- 服務頁：適合誰、包含什麼、在哪裡拍、怎麼準備、常見問題。

```text
I'm the photographer behind Jcphotovision, a portrait photography studio in Tallahassee, Florida. My website is https://jcphotovision.com. Please help me write the text for one page of it: the "Outdoor Sessions" session page.

My studio facts (if I made a "Studio basics" sheet, I've pasted it here; otherwise this stays empty):
[paste here]

How we'll work
1. Interview me first. Ask me the questions under "Questions" two or three at a time, and wait for my answers. If an answer is vague, ask one follow-up for specifics: a number, a place name, an example.
2. Use only facts I give you or that are in my studio facts. Never invent places, prices, numbers, years, credentials, awards, client stories or reviews. If I skip something or don't know, leave it out or write [TO CONFIRM: what's missing].
3. Once every question is answered, write the result exactly in the format under "Output". Then ask me whether anything is wrong, and fix it.

How to write
- US English, first person ("I", "my"); warm, confident and plain.
- Open every section with the direct answer, then the details.
- Be specific: what's included, how long, how many photos, where. Avoid generic lines such as "capture memories that last a lifetime" or "tell your story".
- Name Tallahassee and the real places I mention where they fit naturally. Never repeat keywords for their own sake.
- The studio name is always "Jcphotovision" (capital J, no "s").
- Length of the page draft: 500–800 words.

About this page
This page describes one of my sessions: Outdoor Sessions. People may find it by searching for phrases like "outdoor photoshoot Tallahassee", "family photographer Tallahassee", "maternity photographer Tallahassee", "lifestyle photographer Tallahassee". It should help them decide whether this session is right for them, and book it.

What the website says now (confirm or correct each line)
- Tagline: Portraits on location
- Description: Suitable for lifestyle photography, birthdays, family, maternity, and outdoor portraits.
- Packages: Bronze Package: $200, 1 hour; Silver Package: $300, 2 hours; Golden Package: $400, 3 hours
- Add-ons offered on the website: hair & makeup artist, extra hour, additional look, extra retouched images, rush delivery, fine art print set

Questions
1. Who is this session for? Give two or three typical examples of clients.
2. What happens during the session, step by step?
3. What exactly is included in each package: time, outfits or looks, locations or backdrops, and how many edited photos?
4. Where does it take place? Name the real places you use.
5. How should clients prepare, and what should they wear or bring?
6. How long until they receive their photos, and how?
7. What are the three to five questions clients ask you most about this session? How do you answer them?
8. Which locations do you use, and which are best in each season (spring flowers, fall leaves)?
9. What time of day do you recommend, and why?
10. How many locations fit into one session?
11. Do any locations need a permit or an entry fee? Who pays for it?
12. What happens if the weather is bad?

Output (in Markdown)
## Facts I confirmed
- One fact per line, only things I said: prices, durations, places, numbers, policies.
## Search listing
- Title (under 60 characters, includes "Tallahassee"):
- Description (under 155 characters):
## Page draft
### Intro (60–100 words: who it's for, where, and the starting price)
### Who it's for
### What's included (one short paragraph per package, with its price and time)
### Where we shoot
### How to prepare
### After the session (how and when the photos arrive)
### Questions about Outdoor Sessions (3–6 questions, each answered in 1–3 sentences)
## To confirm
- Every [TO CONFIRM] item, or "None".
```

### Event Sessions

- 頁面：/services/event-sessions　長度：500–800 words
- 服務頁：適合誰、包含什麼、在哪裡拍、怎麼準備、常見問題。

```text
I'm the photographer behind Jcphotovision, a portrait photography studio in Tallahassee, Florida. My website is https://jcphotovision.com. Please help me write the text for one page of it: the "Event Sessions" session page.

My studio facts (if I made a "Studio basics" sheet, I've pasted it here; otherwise this stays empty):
[paste here]

How we'll work
1. Interview me first. Ask me the questions under "Questions" two or three at a time, and wait for my answers. If an answer is vague, ask one follow-up for specifics: a number, a place name, an example.
2. Use only facts I give you or that are in my studio facts. Never invent places, prices, numbers, years, credentials, awards, client stories or reviews. If I skip something or don't know, leave it out or write [TO CONFIRM: what's missing].
3. Once every question is answered, write the result exactly in the format under "Output". Then ask me whether anything is wrong, and fix it.

How to write
- US English, first person ("I", "my"); warm, confident and plain.
- Open every section with the direct answer, then the details.
- Be specific: what's included, how long, how many photos, where. Avoid generic lines such as "capture memories that last a lifetime" or "tell your story".
- Name Tallahassee and the real places I mention where they fit naturally. Never repeat keywords for their own sake.
- The studio name is always "Jcphotovision" (capital J, no "s").
- Length of the page draft: 500–800 words.

About this page
This page describes one of my sessions: Event Sessions. People may find it by searching for phrases like "event photographer Tallahassee", "birthday party photographer Tallahassee", "baby shower photographer Tallahassee", "family reunion photographer Tallahassee". It should help them decide whether this session is right for them, and book it.

What the website says now (confirm or correct each line)
- Tagline: Coverage for your event
- Description: Photography coverage for your event — by the hour, for half a day or for the full day.
- Packages: Bronze Package: $250, 2 hours; Silver Package (Half day): $550, 4 hours; Golden Package (Full day): $1,050, 8 hours
- Add-ons offered on the website: hair & makeup artist, extra hour, additional look, extra retouched images, rush delivery, fine art print set

Questions
1. Who is this session for? Give two or three typical examples of clients.
2. What happens during the session, step by step?
3. What exactly is included in each package: time, outfits or looks, locations or backdrops, and how many edited photos?
4. Where does it take place? Name the real places you use.
5. How should clients prepare, and what should they wear or bring?
6. How long until they receive their photos, and how?
7. What are the three to five questions clients ask you most about this session? How do you answer them?
8. Which events do you cover: birthday parties, baby showers, family reunions, company events, others?
9. How is the time counted: does it include arriving and setting up?
10. Roughly how many edited photos do clients get per hour of coverage?
11. Do you mix candid photos with posed group photos? Can clients send a list of must-have shots?
12. Do you cover events outside Tallahassee?

Output (in Markdown)
## Facts I confirmed
- One fact per line, only things I said: prices, durations, places, numbers, policies.
## Search listing
- Title (under 60 characters, includes "Tallahassee"):
- Description (under 155 characters):
## Page draft
### Intro (60–100 words: who it's for, where, and the starting price)
### Who it's for
### What's included (one short paragraph per package, with its price and time)
### Where we shoot
### How to prepare
### After the session (how and when the photos arrive)
### Questions about Event Sessions (3–6 questions, each answered in 1–3 sentences)
## To confirm
- Every [TO CONFIRM] item, or "None".
```

### Proposal & Wedding Sessions

- 頁面：/services/proposal-wedding-sessions　長度：500–800 words
- 服務頁：適合誰、包含什麼、在哪裡拍、怎麼準備、常見問題。

```text
I'm the photographer behind Jcphotovision, a portrait photography studio in Tallahassee, Florida. My website is https://jcphotovision.com. Please help me write the text for one page of it: the "Proposal & Wedding Sessions" session page.

My studio facts (if I made a "Studio basics" sheet, I've pasted it here; otherwise this stays empty):
[paste here]

How we'll work
1. Interview me first. Ask me the questions under "Questions" two or three at a time, and wait for my answers. If an answer is vague, ask one follow-up for specifics: a number, a place name, an example.
2. Use only facts I give you or that are in my studio facts. Never invent places, prices, numbers, years, credentials, awards, client stories or reviews. If I skip something or don't know, leave it out or write [TO CONFIRM: what's missing].
3. Once every question is answered, write the result exactly in the format under "Output". Then ask me whether anything is wrong, and fix it.

How to write
- US English, first person ("I", "my"); warm, confident and plain.
- Open every section with the direct answer, then the details.
- Be specific: what's included, how long, how many photos, where. Avoid generic lines such as "capture memories that last a lifetime" or "tell your story".
- Name Tallahassee and the real places I mention where they fit naturally. Never repeat keywords for their own sake.
- The studio name is always "Jcphotovision" (capital J, no "s").
- Length of the page draft: 500–800 words.

About this page
This page describes one of my sessions: Proposal & Wedding Sessions. People may find it by searching for phrases like "proposal photographer Tallahassee", "surprise proposal photographer", "engagement photos Tallahassee", "elopement photographer Tallahassee", "courthouse wedding photographer Tallahassee". It should help them decide whether this session is right for them, and book it. Visitors can also ask for a quote or a consultation from this page.

What the website says now (confirm or correct each line)
- Tagline: Proposals, engagements and intimate weddings
- Description: Suitable for surprise proposals, engagements, intimate weddings, and elopements.
- Packages: Bronze Package: $150, 30 minutes; Silver Package: $250, 1 hour; Golden Package: $450, 4 hours
- Add-ons offered on the website: hair & makeup artist, extra hour, additional look, extra retouched images, rush delivery, fine art print set

Questions
1. Who is this session for? Give two or three typical examples of clients.
2. What happens during the session, step by step?
3. What exactly is included in each package: time, outfits or looks, locations or backdrops, and how many edited photos?
4. Where does it take place? Name the real places you use.
5. How should clients prepare, and what should they wear or bring?
6. How long until they receive their photos, and how?
7. What are the three to five questions clients ask you most about this session? How do you answer them?
8. How do you plan a surprise proposal with the person proposing: how you stay in touch, where you hide, the signal?
9. Which places do you recommend for a proposal in Tallahassee?
10. Do you photograph an engagement session right after the proposal?
11. Which weddings do you photograph: courthouse weddings, elopements, small weddings? Up to how many guests?
12. When should couples ask for a quote or a consultation instead of booking a package?

Output (in Markdown)
## Facts I confirmed
- One fact per line, only things I said: prices, durations, places, numbers, policies.
## Search listing
- Title (under 60 characters, includes "Tallahassee"):
- Description (under 155 characters):
## Page draft
### Intro (60–100 words: who it's for, where, and the starting price)
### Who it's for
### What's included (one short paragraph per package, with its price and time)
### Where we shoot
### How to prepare
### After the session (how and when the photos arrive)
### Questions about Proposal & Wedding Sessions (3–6 questions, each answered in 1–3 sentences)
## To confirm
- Every [TO CONFIRM] item, or "None".
```

### Headshot Sessions

- 頁面：/services/headshot-sessions　長度：500–800 words
- 服務頁：適合誰、包含什麼、在哪裡拍、怎麼準備、常見問題。

```text
I'm the photographer behind Jcphotovision, a portrait photography studio in Tallahassee, Florida. My website is https://jcphotovision.com. Please help me write the text for one page of it: the "Headshot Sessions" session page.

My studio facts (if I made a "Studio basics" sheet, I've pasted it here; otherwise this stays empty):
[paste here]

How we'll work
1. Interview me first. Ask me the questions under "Questions" two or three at a time, and wait for my answers. If an answer is vague, ask one follow-up for specifics: a number, a place name, an example.
2. Use only facts I give you or that are in my studio facts. Never invent places, prices, numbers, years, credentials, awards, client stories or reviews. If I skip something or don't know, leave it out or write [TO CONFIRM: what's missing].
3. Once every question is answered, write the result exactly in the format under "Output". Then ask me whether anything is wrong, and fix it.

How to write
- US English, first person ("I", "my"); warm, confident and plain.
- Open every section with the direct answer, then the details.
- Be specific: what's included, how long, how many photos, where. Avoid generic lines such as "capture memories that last a lifetime" or "tell your story".
- Name Tallahassee and the real places I mention where they fit naturally. Never repeat keywords for their own sake.
- The studio name is always "Jcphotovision" (capital J, no "s").
- Length of the page draft: 500–800 words.

About this page
This page describes one of my sessions: Headshot Sessions. People may find it by searching for phrases like "headshots Tallahassee", "professional headshots Tallahassee", "LinkedIn headshots", "actor headshots Tallahassee", "corporate headshots Tallahassee". It should help them decide whether this session is right for them, and book it.

What the website says now (confirm or correct each line)
- Tagline: Headshots and professional portraits
- Description: Suitable for acting headshots, professional headshots, corporate portraits, and personal profiles.
- Packages: Bronze Package: $100, 30 minutes; Silver Package: $200, 1 hour; Golden Package: $300, 2 hours
- Add-ons offered on the website: hair & makeup artist, extra hour, additional look, extra retouched images, rush delivery, fine art print set

Questions
1. Who is this session for? Give two or three typical examples of clients.
2. What happens during the session, step by step?
3. What exactly is included in each package: time, outfits or looks, locations or backdrops, and how many edited photos?
4. Where does it take place? Name the real places you use.
5. How should clients prepare, and what should they wear or bring?
6. How long until they receive their photos, and how?
7. What are the three to five questions clients ask you most about this session? How do you answer them?
8. Who books headshots with you: actors, professionals, teams, students?
9. What should clients wear, and how many outfits are useful?
10. Which backgrounds can they choose from?
11. How much retouching do you do, and how fast can headshots be delivered?
12. Do you photograph teams at their office? How is that priced?

Output (in Markdown)
## Facts I confirmed
- One fact per line, only things I said: prices, durations, places, numbers, policies.
## Search listing
- Title (under 60 characters, includes "Tallahassee"):
- Description (under 155 characters):
## Page draft
### Intro (60–100 words: who it's for, where, and the starting price)
### Who it's for
### What's included (one short paragraph per package, with its price and time)
### Where we shoot
### How to prepare
### After the session (how and when the photos arrive)
### Questions about Headshot Sessions (3–6 questions, each answered in 1–3 sentences)
## To confirm
- Every [TO CONFIRM] item, or "None".
```

### Creativity Sessions

- 頁面：/services/creativity-sessions　長度：500–800 words
- 服務頁：適合誰、包含什麼、在哪裡拍、怎麼準備、常見問題。

```text
I'm the photographer behind Jcphotovision, a portrait photography studio in Tallahassee, Florida. My website is https://jcphotovision.com. Please help me write the text for one page of it: the "Creativity Sessions" session page.

My studio facts (if I made a "Studio basics" sheet, I've pasted it here; otherwise this stays empty):
[paste here]

How we'll work
1. Interview me first. Ask me the questions under "Questions" two or three at a time, and wait for my answers. If an answer is vague, ask one follow-up for specifics: a number, a place name, an example.
2. Use only facts I give you or that are in my studio facts. Never invent places, prices, numbers, years, credentials, awards, client stories or reviews. If I skip something or don't know, leave it out or write [TO CONFIRM: what's missing].
3. Once every question is answered, write the result exactly in the format under "Output". Then ask me whether anything is wrong, and fix it.

How to write
- US English, first person ("I", "my"); warm, confident and plain.
- Open every section with the direct answer, then the details.
- Be specific: what's included, how long, how many photos, where. Avoid generic lines such as "capture memories that last a lifetime" or "tell your story".
- Name Tallahassee and the real places I mention where they fit naturally. Never repeat keywords for their own sake.
- The studio name is always "Jcphotovision" (capital J, no "s").
- Length of the page draft: 500–800 words.

About this page
This page describes one of my sessions: Creativity Sessions. People may find it by searching for phrases like "creative photoshoot Tallahassee", "themed photoshoot", "model portfolio photographer Tallahassee", "brand photographer Tallahassee", "Sweet 16 photoshoot Tallahassee". It should help them decide whether this session is right for them, and book it. Visitors can also propose a creative collaboration from this page.

What the website says now (confirm or correct each line)
- Tagline: Portfolios, branding and creative collaborations
- Description: Suitable for model portfolio development, creative collaborations, business branding, fashion, editorial photography, commercial content, and creative campaigns.
- Packages: Bronze Package: $150, 1 hour; Silver Package: $250, 2 hours; Golden Package: $350, 3 hours
- Add-ons offered on the website: hair & makeup artist, extra hour, additional look, extra retouched images, rush delivery, fine art print set

Questions
1. Who is this session for? Give two or three typical examples of clients.
2. What happens during the session, step by step?
3. What exactly is included in each package: time, outfits or looks, locations or backdrops, and how many edited photos?
4. Where does it take place? Name the real places you use.
5. How should clients prepare, and what should they wear or bring?
6. How long until they receive their photos, and how?
7. What are the three to five questions clients ask you most about this session? How do you answer them?
8. Which kinds of creative work do you do: model portfolios, branding, fashion, editorial, themed concepts?
9. How do you develop a concept with a client: moodboard, styling, props, sets?
10. Who provides styling, wardrobe and props?
11. Can businesses use the photos commercially? What usage rights are included?
12. Which kinds of collaborations are you open to?
13. Describe two or three themed shoots you've done that you're proud of.

Output (in Markdown)
## Facts I confirmed
- One fact per line, only things I said: prices, durations, places, numbers, policies.
## Search listing
- Title (under 60 characters, includes "Tallahassee"):
- Description (under 155 characters):
## Page draft
### Intro (60–100 words: who it's for, where, and the starting price)
### Who it's for
### What's included (one short paragraph per package, with its price and time)
### Where we shoot
### How to prepare
### After the session (how and when the photos arrive)
### Questions about Creativity Sessions (3–6 questions, each answered in 1–3 sentences)
## To confirm
- Every [TO CONFIRM] item, or "None".
```

### Portfolio collections and photo descriptions

- 頁面：/portfolio　長度：7 collections, 85 photos
- 作品集 7 個分類的說明，以及每張照片一句「拍了什麼、在哪裡」。可以把照片上傳給 AI 一起看。

```text
I'm the photographer behind Jcphotovision, a portrait photography studio in Tallahassee, Florida. My website is https://jcphotovision.com. Please help me write the text for my portfolio: a short description of each collection, and a one-line description of each photo. Search engines and screen readers use the photo descriptions, so they must say what is in the photo and, when I tell you, where it was taken.

How we'll work
1. Go one collection at a time. Show me that collection's current description and its photo list, then ask: what's the idea behind the collection, who is it for, where were the photos taken, and is each photo's description right? I may answer for all photos at once, or say "skip".
2. Use only facts I give you. Never invent places, seasons or details. Never use a client's name unless I say they agreed.
3. When all collections are done, write the result exactly in the format under "Output". Then ask me whether anything is wrong, and fix it.

How to write
- US English; collection descriptions in a warm, plain voice; photo descriptions short and factual.
- Each photo description is under 125 characters: what is in the photo, then where and when if I told you. Example: "Graduate in cap and gown beside a campus fountain, spring".
- The studio name is always "Jcphotovision" (capital J, no "s").

The collections and photos now on the website
Collection: Milestones (Birthdays & sweet sixteens), location now: "In the studio", 12 photos
Description now: First birthdays, sweet sixteens and every big number after — themed sets built around the person turning another year.
1. sweet-sixteen-cake.webp — Sweet sixteen portrait seated on a white cake
2. sweet-sixteen-roses.webp — Sweet sixteen portrait in a circle of roses
3. twenty-sequin.webp — Birthday portrait in black sequins
4. first-birthday-boss.webp — First birthday portrait in a tiny tuxedo
5. sweet-sixteen-balloons.webp — Sweet sixteen portrait with rose-gold 16 balloons
6. cake-twenty-two.webp — Birthday portrait with cake and flowers
7. sweet-sixteen-kiss.webp — Birthday portrait blowing a kiss beside a cake
8. twenty-one.webp — Twenty-first birthday portrait in a yellow dress
9. farm-birthday.webp — Farm-themed birthday portrait of a little girl
10. roses-smile.webp — Smiling portrait with a bouquet of pink roses
11. sweet-sixteen-cake-hold.webp — Birthday portrait holding a small cake
12. sweet-sixteen-pair.webp — Sweet sixteen portrait in white and pink

Collection: The Graduates (Graduation portraits), location now: "On campus & in the studio", 13 photos
Description now: Caps, gowns, stoles and the campus spots that meant the most — graduation portraits on location and in the studio.
1. grad-campus.webp — Graduate in front of a campus fountain and towers
2. grad-laughing.webp — Laughing graduate in cap and gown
3. grad-stairs.webp — Graduate seated on stone stairs holding her cap
4. grad-red-backdrop.webp — Graduate tossing papers against a red backdrop
5. grad-fountain.webp — Graduate with a sash seated by a campus fountain
6. grad-window.webp — Graduate in front of a tall arched window
7. grad-letters.webp — Graduate in cap and stole in front of GRAD letters
8. grad-gold-dress.webp — Graduate in a gold dress and green cap outdoors
9. grad-balcony.webp — Graduate on a wrought-iron staircase in window light
10. grad-class-of.webp — Graduate beside a class-of sign
11. grad-champagne.webp — Graduate popping champagne on a brick wall
12. grad-monochrome.webp — Black-and-white graduation portrait on a staircase
13. grad-white-top.webp — Portrait in white by a wrought-iron railing

Collection: Color Studies (Creative & themed sets), location now: "In the studio", 17 photos
Description now: Clouds, hearts, guitars and bold colour — creative shoots dreamed up with each client, styled down to the last detail.
1. clouds-heart.webp — Creative portrait seated among clouds under a heart-shaped sky
2. blue-braids.webp — Close portrait with braids against a blue backdrop
3. pink-hearts.webp — Portrait in pink tulle among roses and hearts
4. guitar-standing.webp — Rock-styled portrait with an electric guitar
5. clouds-sugar-pie.webp — Creative cloud set with a giant plush toy
6. fur-hood.webp — Close portrait in a fur hood with glitter make-up
7. blue-curtain.webp — Portrait in front of blue drapes and flowers
8. red-hearts.webp — Portrait with red hair on a pedestal of roses
9. glitter-red.webp — Portrait with jewelled make-up on red
10. blue-bonnet.webp — Portrait in a crochet top and satin bonnet on blue
11. valentine.webp — Valentine's Day themed creative portrait
12. orange-glasses.webp — Portrait in tinted glasses against yellow
13. guitar-crouch.webp — Crouching portrait with an electric guitar
14. glitter-scream.webp — Expressive portrait with jewelled make-up
15. blue-crochet.webp — Portrait in crochet with a satin bow on blue
16. guitar-scream.webp — Rock-styled portrait mid-shout with a guitar
17. crew-urban.webp — Group of friends styled for an urban shoot

Collection: Glow (Studio beauty portraits), location now: "In the studio", 11 photos
Description now: Polished hair and make-up, soft light and roses — beauty portraits that feel like the best version of you.
1. pink-rose.webp — Beauty portrait with a pink rose in red hair
2. rose-glam.webp — Glam portrait with a red rose in her hair
3. curls-yellow.webp — Portrait with curls against a yellow backdrop
4. braids-glam.webp — Glam portrait with long braids
5. over-shoulder.webp — Over-the-shoulder portrait with a pink rose
6. red-glam.webp — Glam portrait with red hair on pink
7. rose-bite.webp — Beauty portrait holding a red rose
8. off-shoulder.webp — Studio portrait in an off-shoulder dress
9. nails-glam.webp — Beauty portrait with hands framing the face
10. curls-smile.webp — Smiling portrait with curls on yellow
11. cowboy-hat.webp — Soft portrait in a black cowboy hat

Collection: Family Ties (Families & siblings), location now: "Studio & on location", 15 photos
Description now: Mothers, daughters, brothers and the whole extended family — portraits of the people who matter most, together.
1. mother-son-sweater.webp — Mother hugging her son outdoors
2. mother-child-orange.webp — Mother and child against a warm studio backdrop
3. christmas-shoulders.webp — Holiday portrait of a mother with her son on her shoulders
4. family-pink.webp — Three generations of a family dressed in pink
5. mother-kids-faces.webp — Mother and two children cheek to cheek
6. siblings-sepia.webp — Big brother holding his baby sibling
7. mother-daughter-stack.webp — Mother and daughter portrait, faces stacked
8. christmas-family.webp — Large family holiday portrait
9. mother-kids-autumn.webp — Mother with her two children in autumn light
10. mother-daughter-hug.webp — Mother and daughter embracing in the studio
11. mother-kids-outdoor.webp — Mother with her two boys outdoors
12. family-porch.webp — Family of three on a porch
13. mother-daughter-porch.webp — Mother and daughter laughing on a porch
14. family-reunion.webp — Extended family group portrait outdoors
15. mother-baby-kiss.webp — Mother kissing her baby

Collection: New Life (Maternity & newborn), location now: "In the studio", 6 photos
Description now: Expecting parents and brand-new babies — gentle portraits of the season when everything changes.
1. maternity-tulle.webp — Maternity portrait in a blue tulle gown
2. maternity-hold.webp — Expecting couple embracing in the studio
3. newborn-month.webp — One-month newborn portrait
4. maternity-standing.webp — Expecting couple standing together
5. baby-gaze.webp — Close-up of a baby looking into the camera
6. maternity-couple.webp — Expecting couple seated against a warm backdrop

Collection: Modern Men (Men's portraiture), location now: "Studio & on location", 11 photos
Description now: Sharp suits, denim and a little attitude — confident portraits for men, in the studio and out on the street.
1. suit-cigar.webp — Man in a checked suit with a cigar
2. locs-portrait.webp — Portrait of a man with locs
3. fence-sitting.webp — Man seated against a chain-link fence
4. white-suit.webp — Man in a white suit and sunglasses
5. denim-orange.webp — Man in denim with a duffel bag on orange
6. fence-jacket.webp — Man in a quilted jacket outdoors
7. denim-door.webp — Man in denim in front of a blue door
8. flag-front.webp — Man holding a flag outdoors
9. locs-grit.webp — Intense portrait of a man with locs
10. fence-scream.webp — Expressive portrait of a man outdoors
11. flag-back.webp — Man beside a flag on a fence

Output (in Markdown)
For each collection:
### Collection title
- Subtitle (under 6 words):
- Location (short, for example "In the studio" or a real place):
- Description (50–120 words):
- Photos:
| File | Description |
|---|---|
| file name | new description |

Then:
## To confirm
- Every open question, or "None".
```

### A new session page

- 頁面：a new page　長度：500–800 words
- 如果決定為孕婦照、家庭照、新生兒、Sweet 16 等加開服務頁，用這一份；先把方括號裡的名稱和價格換掉。

```text
I'm the photographer behind Jcphotovision, a portrait photography studio in Tallahassee, Florida. My website is https://jcphotovision.com. Please help me write the text for one page of it: the "[SESSION NAME, for example Maternity Sessions]" session page.

My studio facts (if I made a "Studio basics" sheet, I've pasted it here; otherwise this stays empty):
[paste here]

How we'll work
1. Interview me first. Ask me the questions under "Questions" two or three at a time, and wait for my answers. If an answer is vague, ask one follow-up for specifics: a number, a place name, an example.
2. Use only facts I give you or that are in my studio facts. Never invent places, prices, numbers, years, credentials, awards, client stories or reviews. If I skip something or don't know, leave it out or write [TO CONFIRM: what's missing].
3. Once every question is answered, write the result exactly in the format under "Output". Then ask me whether anything is wrong, and fix it.

How to write
- US English, first person ("I", "my"); warm, confident and plain.
- Open every section with the direct answer, then the details.
- Be specific: what's included, how long, how many photos, where. Avoid generic lines such as "capture memories that last a lifetime" or "tell your story".
- Name Tallahassee and the real places I mention where they fit naturally. Never repeat keywords for their own sake.
- The studio name is always "Jcphotovision" (capital J, no "s").
- Length of the page draft: 500–800 words.

About this page
This page describes one of my sessions: [SESSION NAME, for example Maternity Sessions]. People may find it by searching for phrases like "[SESSION TYPE] photographer Tallahassee", "[SESSION TYPE] photos Tallahassee". It should help them decide whether this session is right for them, and book it. This session doesn't have its own page yet; this will be its first version.

What the website says now (confirm or correct each line)
- Packages: [list the packages and prices here]
- Add-ons offered on the website: hair & makeup artist, extra hour, additional look, extra retouched images, rush delivery, fine art print set

Questions
1. Who is this session for? Give two or three typical examples of clients.
2. What happens during the session, step by step?
3. What exactly is included in each package: time, outfits or looks, locations or backdrops, and how many edited photos?
4. Where does it take place? Name the real places you use.
5. How should clients prepare, and what should they wear or bring?
6. How long until they receive their photos, and how?
7. What are the three to five questions clients ask you most about this session? How do you answer them?
8. What should this session be called on the website, and what are its packages and prices?
9. How is it different from my other sessions?

Output (in Markdown)
## Facts I confirmed
- One fact per line, only things I said: prices, durations, places, numbers, policies.
## Search listing
- Title (under 60 characters, includes "Tallahassee"):
- Description (under 155 characters):
## Page draft
### Intro (60–100 words: who it's for, where, and the starting price)
### Who it's for
### What's included (one short paragraph per package, with its price and time)
### Where we shoot
### How to prepare
### After the session (how and when the photos arrive)
### Questions about [SESSION NAME, for example Maternity Sessions] (3–6 questions, each answered in 1–3 sentences)
## To confirm
- Every [TO CONFIRM] item, or "None".
```

## 第三批：2027 年 4 月起，每月 1–2 篇

指南文章。

### Guide article

- 頁面：a new article　長度：800–1,500 words
- 每月 1–2 篇的指南文章，例如「FSU 畢業照拍攝地點」。先把 [TOPIC] 換成題目。

```text
I'm the photographer behind Jcphotovision, a portrait photography studio in Tallahassee, Florida. My website is https://jcphotovision.com. Please help me write the text for one page of it: a guide article on my website about [TOPIC, for example "Where to take graduation photos at FSU"].

My studio facts (if I made a "Studio basics" sheet, I've pasted it here; otherwise this stays empty):
[paste here]

How we'll work
1. Interview me first. Ask me the questions under "Questions" two or three at a time, and wait for my answers. If an answer is vague, ask one follow-up for specifics: a number, a place name, an example.
2. Use only facts I give you or that are in my studio facts. Never invent places, prices, numbers, years, credentials, awards, client stories or reviews. If I skip something or don't know, leave it out or write [TO CONFIRM: what's missing].
3. Once every question is answered, write the result exactly in the format under "Output". Then ask me whether anything is wrong, and fix it.

How to write
- US English, first person ("I", "my"); warm, confident and plain.
- Open every section with the direct answer, then the details.
- Be specific: what's included, how long, how many photos, where. Avoid generic lines such as "capture memories that last a lifetime" or "tell your story".
- Name Tallahassee and the real places I mention where they fit naturally. Never repeat keywords for their own sake.
- The studio name is always "Jcphotovision" (capital J, no "s").
- Length of the page draft: 800–1,500 words.

About this page
Guide articles answer a question that my future clients search for. They should be useful even to someone who never books with me, and they come from my own experience. Each article links to the session it relates to.

Questions
1. Who is this article for, and what question are they trying to answer?
2. What are your own best tips on this topic, from real sessions?
3. Which real places, times of day or seasons should the article name?
4. What mistakes do clients often make, and how can they avoid them?
5. Can you share an example from a session? Leave out names unless the client agreed.
6. Which of my sessions should the article point to?
7. Which of your photos fit this article? Describe each in a line.

Output (in Markdown)
## Facts I confirmed
- One fact per line, only things I said: prices, durations, places, numbers, policies.
## Search listing
- Title (under 60 characters, includes "Tallahassee"):
- Description (under 155 characters):
## Page draft
### Article title
### Introduction (2–3 sentences that answer the main question directly)
### Body (800–1,500 words with 3–6 subheadings)
### Three short questions and answers
### Suggested photos (one line each)
### Which session to link to
## To confirm
- Every [TO CONFIRM] item, or "None".
```
