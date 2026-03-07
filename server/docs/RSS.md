# RSS Auto-share – Full UI Copy

---

## 🧩 PAGE HEADER

**Title**

> 🔄 RSS Auto-share

**Subtitle**

> Tự động đăng bài mới từ blog của bạn lên mạng xã hội.
>
> Không cần đăng thủ công, không bỏ lỡ nội dung mới.

---

## 🟦 INTRO / EMPTY STATE

**Headline**

> Kết nối blog của bạn với mạng xã hội

**Description**

> RSS Auto-share giúp bạn tự động lấy bài viết mới từ website hoặc blog
>
> và đăng lên mạng xã hội theo quy tắc bạn chọn.

**CTA**

> ➕ Thêm RSS Feed

---

## 📝 ADD RSS FEED – STEP 1

### Section title

> Thêm website hoặc RSS feed

### Input label

**Website / Blog URL**

### Placeholder

<pre class="overflow-visible! px-0!" data-start="831" data-end="859"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary" bis_skin_checked="1"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]" bis_skin_checked="1"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2" bis_skin_checked="1"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs" bis_skin_checked="1"></div></div></div><div class="overflow-y-auto p-4" dir="ltr" bis_skin_checked="1"><code class="whitespace-pre!"><span><span>https:</span><span>//yourblog.com</span><span>
</span></span></code></div></div></pre>

### Helper text

> Nhập link website hoặc RSS feed của bạn.
>
> Hệ thống sẽ tự động tìm RSS nếu có.

---

### Button

> 🔍 Tìm RSS

---

## 🔎 DETECTING STATE

> ⏳ Đang tìm RSS feed từ website của bạn…

---

## ✅ RSS FOUND – SUCCESS STATE

**Title**

> ✔️ Đã tìm thấy RSS feed

**Description**

> Chúng tôi sẽ theo dõi các bài viết mới từ nguồn này.

**Badge**

> Native RSS

**Info list**

* Feed URL
* Số bài gần nhất
* Thời gian cập nhật

**CTA**

> Tiếp tục thiết lập

---

## ⚠️ GENERATED RSS – WARNING STATE

**Title**

> ⚠️ Website không công khai RSS

**Description**

> Chúng tôi sẽ tạo RSS tạm thời từ nội dung công khai của website
>
> để theo dõi bài viết mới.

**Badge**

> Generated RSS

**Note**

> RSS được tạo có thể không đầy đủ hoặc cập nhật chậm hơn so với RSS gốc.

**CTA**

> Tiếp tục với RSS này

---

## ❌ RSS NOT FOUND – ERROR STATE

**Title**

> ❌ Không tìm thấy RSS feed

**Description**

> Website có thể không hỗ trợ RSS hoặc chặn truy cập tự động.

**Actions**

* 🔄 Thử lại
* ➕ Nhập RSS feed thủ công
* 📘 Xem hướng dẫn

---

## 👀 PREVIEW CONTENT – STEP 2

### Section title

> Xem trước bài viết

**Description**

> Dưới đây là các bài viết gần nhất từ RSS feed của bạn.

**Table columns**

* Tiêu đề
* Ngày đăng
* Trạng thái

**Empty state**

> Chưa có bài viết nào được phát hiện.

---

## ⚙️ AUTO-SHARE SETTINGS – STEP 3

### Section title

> Cài đặt tự động đăng

---

### Platforms

**Label**

> Đăng lên nền tảng nào?

**Helper**

> Chọn một hoặc nhiều tài khoản mạng xã hội.

---

### Delay

**Label**

> Đăng sau bao lâu?

**Options**

* Ngay khi có bài mới
* Sau 10 phút
* Sau 30 phút
* Sau 1 giờ

---

### Schedule window

**Label**

> Khung giờ đăng

**Helper**

> Chỉ đăng trong khoảng thời gian bạn chọn.

---

## ✍️ CAPTION TEMPLATE – STEP 4

### Section title

> Nội dung bài đăng

**Description**

> Tạo caption tự động cho mỗi bài viết mới.

### Textarea placeholder

<pre class="overflow-visible! px-0!" data-start="2747" data-end="2809"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary" bis_skin_checked="1"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]" bis_skin_checked="1"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2" bis_skin_checked="1"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs" bis_skin_checked="1"></div></div></div><div class="overflow-y-auto p-4" dir="ltr" bis_skin_checked="1"><code class="whitespace-pre!"><span><span>📝 {{title}}

👉 Đọc chi tiết: {{</span><span>link</span><span>}}

</span><span>#blog #update</span><span>
</span></span></code></div></div></pre>

### Helper

> Bạn có thể dùng biến: {{title}}, {{link}}, {{excerpt}}

---

### Toggle – AI rewrite

> 🤖 Dùng AI để viết lại caption

**Helper**

> AI sẽ viết caption phù hợp với mạng xã hội từ nội dung bài viết.

---

## 🔁 DUPLICATE & SAFETY

### Checkbox

> ⬜ Không đăng lại bài viết đã chia sẻ

### Checkbox

> ⬜ Bỏ qua bài viết cũ hơn X ngày

---

## ⚖️ DISCLAIMER – REQUIRED

### Checkbox (bắt buộc)

> ☑️ Tôi xác nhận rằng tôi có quyền sử dụng và chia sẻ nội dung từ website này
>
> và việc tự động đăng lại không vi phạm điều khoản của website nguồn.

---

## 🚀 ACTIVATE

### Primary CTA

> ✅ Bật RSS Auto-share

### Secondary

> Lưu dưới dạng bản nháp

---

## 🟢 ACTIVE STATE – FEED CARD

**Status**

> 🟢 Đang hoạt động

**Info**

* Kiểm tra lần cuối: 10 phút trước
* Bài đã đăng: 12

**Actions**

* ⏸ Tạm dừng
* ✏️ Chỉnh sửa
* 🔄 Kiểm tra ngay
* 🗑 Xóa feed

---

## ⚠️ ERROR STATE – FEED CARD

> ⚠️ Không thể cập nhật RSS
>
> Vui lòng kiểm tra lại nguồn hoặc thử lại sau.

---

## 📘 FOOTER NOTE

> RSS Auto-share hoạt động bằng cách đọc nguồn RSS hoặc nội dung công khai do website cung cấp.
>
> Chúng tôi không lưu trữ nội dung gốc ngoài mục đích tạo bài đăng mạng xã hội theo yêu cầu của bạn.

---

## 🎯 BONUS – MICROCOPY NHỎ NHƯNG ĂN TIỀN

“RSS được kiểm tra mỗi  **30 phút** ”

“Lần đăng gần nhất:  **2 giờ trước** ”

“Feed này đã đăng  **12 bài** ”







# PSEUDO-CODE: AUTO DETECT RSS FEED

> Mục tiêu:
>
> **User nhập 1 URL bất kỳ → hệ thống tự tìm RSS tốt nhất**

---

## 🧠 HIGH-LEVEL FLOW

<pre class="overflow-visible! px-0!" data-start="337" data-end="539"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary" bis_skin_checked="1"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]" bis_skin_checked="1"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2" bis_skin_checked="1"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs" bis_skin_checked="1"></div></div></div><div class="overflow-y-auto p-4" dir="ltr" bis_skin_checked="1"><code class="whitespace-pre! language-text"><span><span>Input URL
  ↓
Normalize URL
  ↓
Try direct RSS endpoints
  ↓
Parse HTML <link rel="alternate">
  ↓
Try common RSS paths
  ↓
(Optional) Generate RSS
  ↓
Validate feed
  ↓
Return result + type
</span></span></code></div></div></pre>

---

## 🧩 CORE FUNCTION

<pre class="overflow-visible! px-0!" data-start="567" data-end="1481"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary" bis_skin_checked="1"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]" bis_skin_checked="1"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2" bis_skin_checked="1"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs" bis_skin_checked="1"></div></div></div><div class="overflow-y-auto p-4" dir="ltr" bis_skin_checked="1"><code class="whitespace-pre! language-pseudo"><span>function detectRSS(inputUrl):
    url = normalizeUrl(inputUrl)

    // 1. Nếu user nhập thẳng RSS
    if isLikelyRSS(url):
        if isValidRSS(url):
            return success(url, type="native")

    // 2. Thử các endpoint RSS phổ biến
    rssCandidates = buildRSSCandidates(url)
    for rssUrl in rssCandidates:
        if isValidRSS(rssUrl):
            return success(rssUrl, type="native")

    // 3. Parse HTML tìm <link rel="alternate">
    html = fetchHTML(url)
    rssLinks = extractRSSLinks(html)
    for rssUrl in rssLinks:
        if isValidRSS(rssUrl):
            return success(rssUrl, type="native")

    // 4. Fallback: generate RSS (opt-in)
    if userAllowsGeneratedRSS:
        generatedRSS = generateRSSFromWebsite(url)
        if isValidRSS(generatedRSS):
            return success(generatedRSS, type="generated")

    // 5. Không tìm được
    return failure("RSS_NOT_FOUND")
</span></code></div></div></pre>

---

## 🔍 SUPPORT FUNCTIONS (CHI TIẾT)

### Normalize URL

<pre class="overflow-visible! px-0!" data-start="1542" data-end="1655"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary" bis_skin_checked="1"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]" bis_skin_checked="1"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2" bis_skin_checked="1"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs" bis_skin_checked="1"></div></div></div><div class="overflow-y-auto p-4" dir="ltr" bis_skin_checked="1"><code class="whitespace-pre! language-pseudo"><span>function normalizeUrl(url):
    remove trailing slash
    ensure protocol (https://)
    return url
</span></code></div></div></pre>

---

### Detect RSS URL nhanh

<pre class="overflow-visible! px-0!" data-start="1687" data-end="1777"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary" bis_skin_checked="1"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]" bis_skin_checked="1"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2" bis_skin_checked="1"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs" bis_skin_checked="1"></div></div></div><div class="overflow-y-auto p-4" dir="ltr" bis_skin_checked="1"><code class="whitespace-pre! language-pseudo"><span>function isLikelyRSS(url):
    return url endsWith (".xml", "/rss", "/feed")
</span></code></div></div></pre>

---

### Build RSS candidates

<pre class="overflow-visible! px-0!" data-start="1809" data-end="2027"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary" bis_skin_checked="1"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]" bis_skin_checked="1"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2" bis_skin_checked="1"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs" bis_skin_checked="1"></div></div></div><div class="overflow-y-auto p-4" dir="ltr" bis_skin_checked="1"><code class="whitespace-pre! language-pseudo"><span>function buildRSSCandidates(url):
    return [
        url + "/rss",
        url + "/rss.xml",
        url + "/feed",
        url + "/feed.xml",
        url + "/blog/rss",
        url + "/blog/feed"
    ]
</span></code></div></div></pre>

---

### Validate RSS

<pre class="overflow-visible! px-0!" data-start="2051" data-end="2396"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary" bis_skin_checked="1"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]" bis_skin_checked="1"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2" bis_skin_checked="1"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs" bis_skin_checked="1"></div></div></div><div class="overflow-y-auto p-4" dir="ltr" bis_skin_checked="1"><code class="whitespace-pre! language-pseudo"><span>function isValidRSS(rssUrl):
    response = fetch(rssUrl, timeout=5s)
    if response.status != 200:
        return false

    contentType = response.headers["content-type"]
    if not contains(contentType, ["xml", "rss", "atom"]):
        return false

    xml = parseXML(response.body)
    return xml contains <channel> or <feed>
</span></code></div></div></pre>

---

### Fetch HTML

<pre class="overflow-visible! px-0!" data-start="2418" data-end="2567"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary" bis_skin_checked="1"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]" bis_skin_checked="1"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2" bis_skin_checked="1"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs" bis_skin_checked="1"></div></div></div><div class="overflow-y-auto p-4" dir="ltr" bis_skin_checked="1"><code class="whitespace-pre! language-pseudo"><span>function fetchHTML(url):
    response = fetch(url, headers={
        "User-Agent": "RSSDetectorBot/1.0"
    })
    return response.body
</span></code></div></div></pre>

---

### Extract RSS from HTML

<pre class="overflow-visible! px-0!" data-start="2600" data-end="2822"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary" bis_skin_checked="1"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]" bis_skin_checked="1"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2" bis_skin_checked="1"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs" bis_skin_checked="1"></div></div></div><div class="overflow-y-auto p-4" dir="ltr" bis_skin_checked="1"><code class="whitespace-pre! language-pseudo"><span>function extractRSSLinks(html):
    document = parseHTML(html)
    links = document.findAll(
        tag="link",
        rel="alternate",
        type contains ["rss", "atom"]
    )
    return links.map(href)
</span></code></div></div></pre>

---

### Generate RSS (Fallback)

<pre class="overflow-visible! px-0!" data-start="2857" data-end="3018"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary" bis_skin_checked="1"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]" bis_skin_checked="1"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2" bis_skin_checked="1"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs" bis_skin_checked="1"></div></div></div><div class="overflow-y-auto p-4" dir="ltr" bis_skin_checked="1"><code class="whitespace-pre! language-pseudo"><span>function generateRSSFromWebsite(url):
    // dùng service convert website → RSS
    // hoặc internal lightweight parser
    return generatedFeedUrl
</span></code></div></div></pre>

---

## 🧪 VALIDATION STEP (RẤT NÊN CÓ)

<pre class="overflow-visible! px-0!" data-start="3061" data-end="3272"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary" bis_skin_checked="1"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]" bis_skin_checked="1"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2" bis_skin_checked="1"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs" bis_skin_checked="1"></div></div></div><div class="overflow-y-auto p-4" dir="ltr" bis_skin_checked="1"><code class="whitespace-pre! language-pseudo"><span>function previewFeed(rssUrl):
    items = fetchLatestItems(rssUrl, limit=5)
    return {
        count: items.length,
        titles: items.map(title),
        publishedDates: items.map(date)
    }
</span></code></div></div></pre>

👉 Nếu items = 0 → cảnh báo user

---

## 🏷️ RESPONSE FORMAT (API)

<pre class="overflow-visible! px-0!" data-start="3343" data-end="3483"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary" bis_skin_checked="1"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]" bis_skin_checked="1"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2" bis_skin_checked="1"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs" bis_skin_checked="1"></div></div></div><div class="overflow-y-auto p-4" dir="ltr" bis_skin_checked="1"><code class="whitespace-pre! language-json"><span><span>{</span><span>
  </span><span>"status"</span><span>:</span><span></span><span>"success"</span><span>,</span><span>
  </span><span>"rssUrl"</span><span>:</span><span></span><span>"https://example.com/feed"</span><span>,</span><span>
  </span><span>"type"</span><span>:</span><span></span><span>"native"</span><span>,</span><span></span><span>// native | generated</span><span>
  </span><span>"itemsPreview"</span><span>:</span><span></span><span>5</span><span>
</span><span>}</span><span>
</span></span></code></div></div></pre>

Hoặc lỗi:

<pre class="overflow-visible! px-0!" data-start="3495" data-end="3618"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary" bis_skin_checked="1"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]" bis_skin_checked="1"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2" bis_skin_checked="1"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs" bis_skin_checked="1"></div></div></div><div class="overflow-y-auto p-4" dir="ltr" bis_skin_checked="1"><code class="whitespace-pre! language-json"><span><span>{</span><span>
  </span><span>"status"</span><span>:</span><span></span><span>"error"</span><span>,</span><span>
  </span><span>"code"</span><span>:</span><span></span><span>"RSS_NOT_FOUND"</span><span>,</span><span>
  </span><span>"message"</span><span>:</span><span></span><span>"Website does not provide a readable RSS feed"</span><span>
</span><span>}</span><span>
</span></span></code></div></div></pre>

---

## 🧠 BEST PRACTICE (RẤT QUAN TRỌNG)

* ⏱️ Timeout ngắn (3–5s)
* 🧠 Cache detect result
* 🧾 Log:
  * URL
  * Step fail
  * Response code
* 🛑 Không retry quá nhiều
* 🔒 Không fetch JS / assets

---

## 🧭 UX STATUS MAP

| Backend Result | UI State     |
| -------------- | ------------ |
| native RSS     | ✅ Success   |
| generated RSS  | ⚠️ Warning |
| not found      | ❌ Error     |
| timeout        | ⚠️ Retry   |
