# TikTok Platform – Content Posting, Scopes, Research, Data Portability, Login, Webhooks

> Tài liệu này tổng hợp **những gì TikTok Platform cho phép làm được** (Content Posting, Login Kit, Research API, Data Portability, Webhooks…) và cách map vào web app quản lý social hiện tại.
>
> Nguồn: TikTok Developers – Scopes, Content Posting API, Login Kit Web, Research API, Data Portability API, Sandbox, Webhooks, Rate Limits, Developer Guidelines.

---

## 1. Ảnh tổng quan & mô hình quyền (scopes)

### 1.1. Các sản phẩm chính liên quan

- **Login Kit (Web)**  
  OAuth2 cho phép user **đăng nhập / connect tài khoản TikTok** với app của bạn → sinh `access_token` + `open_id`.

- **Content Posting API**  
  Cho phép **đăng video và ảnh trực tiếp** lên profile của user đã ủy quyền (Direct Post) + kiểm tra trạng thái bài đăng.

- **Research API**  
  Cho phép **query dữ liệu công khai** (video, comment, hashtag…) cho mục đích nghiên cứu, phân tích xu hướng (không phải analytics tài khoản cá nhân).

- **Data Portability API**  
  Cho phép app, với sự **đồng ý rõ ràng** của user, yêu cầu TikTok xuất bản sao dữ liệu cá nhân (activity, posts/profile, direct messages, all data…).

- **Webhooks**  
  Cơ chế TikTok **push sự kiện** sang URL callback của bạn (ví dụ: data export đã sẵn sàng cho Data Portability).

- **Display API / Embed Videos**  
  Cho phép **embed video TikTok** vào trang web (dùng oEmbed hoặc snippet `blockquote` + `embed.js`).

- **Sandbox**  
  Môi trường test **không cần app Live**; dùng để thử login, cấu hình product… trước khi submit review (có giới hạn: không hỗ trợ Content Posting cho public videos & Data Portability).

### 1.2. Scopes quan trọng cần biết

Trên trang **Scopes Reference**, TikTok định nghĩa hàng loạt scopes; các scope chính hữu ích cho app này:

- Nhóm **user** (Login Kit):
  - `user.info.basic`: đọc info cơ bản (avatar, display name, open_id…).
  - `user.info.profile`: đọc thêm profile link, bio, trạng thái verified.
  - `user.info.stats`: đọc các thống kê tổng quan (likes, followers, following, video count).

- Nhóm **video** (Content Posting / List):
  - `video.list`: đọc danh sách **public videos** của user (bị giới hạn, không phải feed chỉnh sửa đầy đủ như Facebook – cần xem doc chi tiết trước khi dùng).
  - `video.publish`: **post trực tiếp nội dung** lên TikTok (Direct Post).
  - `video.upload`: upload nội dung dạng draft để user chỉnh sửa trong app TikTok rồi tự post.

- Nhóm **Research**:
  - `research.data.basic`: truy cập dữ liệu công khai phục vụ nghiên cứu (sử dụng cho `/v2/research/video/query/` và `/v2/research/video/comment/list/`).

- Nhóm **Data Portability**:
  - `portability.all.single` / `portability.all.ongoing`: yêu cầu xuất toàn bộ dữ liệu một lần / liên tục.
  - `portability.postsandprofile.single` / `.ongoing`: xuất dữ liệu posts + profile.
  - `portability.activity.single` / `.ongoing`: xuất dữ liệu activity.
  - `portability.directmessages.single` / `.ongoing`: xuất dữ liệu direct messages.

> Lưu ý: mọi scope **đều cần được TikTok duyệt** trong app review. Một số scope (đặc biệt là Research & Portability) chỉ dành cho use case rất hẹp và yêu cầu hồ sơ chi tiết.

---

## 2. Content Posting API – Khả năng & giới hạn

### 2.1. Kết nối tài khoản (Connect account) với Login Kit + `video.publish`

1. Tạo **app** trên TikTok for Developers.
2. Thêm **product Content Posting API** và bật **Direct Post**.
3. Thêm **product Login Kit**; cấu hình **Redirect URI** (bắt buộc `https`, tối đa 10 URI, không query/hash dynamic).
4. Yêu cầu scope:
   - `user.info.basic` (bắt buộc để lấy info user).
   - `video.publish` (để post trực tiếp).
   - (Tuỳ chọn) `user.info.profile`, `user.info.stats` nếu cần.
5. Flow user:
   - FE redirect user tới `https://www.tiktok.com/v2/auth/authorize/` với params:
     - `client_key`, `scope`, `redirect_uri`, `response_type=code`, `state` (CSRF token).
   - User login TikTok, grant permissions.
   - TikTok redirect về `redirect_uri` với `code`, `scopes`, `state`.
   - BE kiểm tra `state`, gọi **token endpoint** → nhận `access_token`, `refresh_token`, `open_id`.
6. Lưu `open_id`, `access_token`, `refresh_token`, scopes vào DB (bảng social accounts TikTok).

=> Đây là bước nền tảng để mọi API (Content Posting, Research, Portability…) hoạt động.

### 2.2. Truy vấn thông tin creator (Query Creator Info)

- Endpoint "Query Creator Info" cho phép lấy:
  - Avatar URL, username, nickname.
  - Tập các **privacy options** được hỗ trợ (`PUBLIC_TO_EVERYONE`, `MUTUAL_FOLLOW_FRIENDS`, `SELF_ONLY`).
  - Flags như `comment_disabled`, `duet_disabled`, `stitch_disabled`, giới hạn độ dài video…

Use case trong app:
- Hiển thị info tài khoản TikTok đã connect trong UI.
- Xác định **các tuỳ chọn privacy hợp lệ** trước khi cho user cấu hình post.

### 2.3. Đăng video (Video Direct Post)

Flow chuẩn:

1. BE nhận request tạo post từ FE (caption, privacy, tuỳ chọn duet/comment/stitch, nguồn video).
2. Gọi **`/v2/post/publish/video/init/`** với:
   - `post_info`:
     - `title` (caption/title, chứa `#hashtag`, `@mention`).
     - `privacy_level` (`PUBLIC_TO_EVERYONE`, `MUTUAL_FOLLOW_FRIENDS`, `SELF_ONLY`).
     - `disable_duet`, `disable_comment`, `disable_stitch`.
     - `video_cover_timestamp_ms` (frame chọn thumbnail).
     - `idempotency_key` (string, optional) - **✅ IMPLEMENTED**: Ngăn duplicate posts khi retry.
   - `source_info`:
     - `source` = `FILE_UPLOAD` hoặc `PULL_FROM_URL`.
     - Nếu `FILE_UPLOAD`: gửi `video_size`, `chunk_size`, `total_chunk_count`.
     - Nếu `PULL_FROM_URL`: gửi `video_url` thuộc domain đã verify.
3. Nhận `publish_id` (và `upload_url` nếu `FILE_UPLOAD`).
4. Nếu `FILE_UPLOAD`: BE gọi `upload_url` bằng HTTP PUT để upload binary.
5. BE gọi **`/v2/post/publish/status/fetch/`** với `publish_id` để kiểm tra trạng thái.

### 2.4. Đăng ảnh (Photo Post)

- Endpoint **`/v2/post/publish/content/init/`** cho **photo post / carousel**:
  - `post_info`: `title`, `description`, `privacy_level`, `disable_comment`, `auto_add_music`, `idempotency_key`…
  - `source_info`:
    - `source` = `PULL_FROM_URL`.
    - `photo_cover_index`.
    - `photo_images[]`: danh sách URL ảnh (domain đã verify).
  - `post_mode` = `DIRECT_POST`.
  - `media_type` = `PHOTO`.

### 2.5. Trạng thái bài đăng

- Dùng `publish_id` để gọi status fetch:
  - Trạng thái: đang xử lý, thành công, lỗi.
  - Map `publish_id` ↔ TikTok video ID / URL (khi response có).
- BE nên lưu metadata (title, privacy, TikTok link…) vào DB để hiển thị trong UI.

### 2.6. Những gì Content Posting **không** hỗ trợ

- ❌ **Không có CRUD đầy đủ**:
  - Không có API sửa (edit) bài sau khi đăng.
  - Không có API xoá.
  - Không có API hide/unhide, share, save.
- ❌ **Không thể lấy full feed/profile posts** của user như Facebook Graph API.
  - Bạn chỉ quản lý chắc chắn được những bài **do app tạo ra**.
- ❌ **Không có insights chi tiết** (view/like/share/comment count) trong Content Posting.
- ❌ **Không có API quản lý comment/like/follow**.
- ❌ **Không có API update profile** (tên, avatar, bio…).

=> Thiết kế hệ thống cần coi TikTok Content Posting như **kênh push nội dung một chiều**, không phải kênh quản lý toàn bộ profile.

---

## 3. Login Kit cho web – Flow OAuth chi tiết

### 3.1. Yêu cầu & cấu hình redirect URI

- Redirect URI bắt buộc phải:
  - Bắt đầu với `https://`.
  - Không có query params động / fragment `#` trong cấu hình (TikTok từ chối).
  - Tối đa 10 URI / app.
- Nên dùng một endpoint tĩnh ở backend, ví dụ:  
  `https://your-app.com/api/auth/tiktok/callback`.

### 3.2. Bảo vệ CSRF với `state`

- Trước khi redirect user tới TikTok, BE/FE tạo **CSRF state token** (random, khó đoán) và lưu vào session/cookie.
- Khi TikTok gọi lại `redirect_uri`, bạn phải **so sánh `state`** trong query string với token đã lưu.
- Nếu không khớp → từ chối request.

### 3.3. Bước redirect tới TikTok

- FE (hoặc BE) redirect tới:

```text
GET https://www.tiktok.com/v2/auth/authorize/
  ?client_key=...       
  &scope=user.info.basic,video.publish
  &response_type=code
  &redirect_uri=...
  &state=<csrf_state>
```

### 3.4. Nhận `code` & đổi sang `access_token`

1. TikTok redirect về `redirect_uri` với `code`, `scopes`, `state`.
2. BE kiểm tra `state`.
3. BE gọi token endpoint (`/v2/oauth/token/`) để đổi `code` → `access_token` (và `refresh_token` nếu có).
4. Lưu `access_token`, `refresh_token`, `open_id`, scopes vào DB.
5. BE chịu trách nhiệm:
   - Lưu secret/token **an toàn**.
   - Refresh token trước khi hết hạn.
   - Quản lý multi-account (nhiều TikTok account trên một user).

---

## 4. Research API – Query videos & comments

> Research API **không phải analytics cho tài khoản của user**, mà là API để truy vấn **dữ liệu công khai** phục vụ nghiên cứu.

### 4.1. Query công khai video – `/v2/research/video/query/`

- Yêu cầu scope: `research.data.basic`.
- HTTP Method: `POST`.
- Headers: `Authorization: Bearer <client_access_token>` (khác user `access_token`).
- Query param: `fields` – danh sách field cần lấy, ví dụ:  
  `id,video_description,create_time,region_code,view_count,like_count,comment_count,hashtag_names,username,...`
- Body:
  - `query`: object chứa `and` / `or` / `not` – mỗi cái là list các điều kiện.
  - `start_date`, `end_date`: khoảng thời gian tạo video (UTC, `YYYYMMDD`, max 30 ngày / query).
  - `max_count`: số video muốn lấy (default 20, tối đa ~100).
  - `cursor`: phân trang.
  - `is_random`: random kết quả hay không.

- Condition ví dụ:
  - Lọc theo `region_code`, `username`, `video_id`, `hashtag_name`, `keyword`, `video_length`, `view_count`, `comment_count`, `music_id`, `effect_id`, v.v.

Use case trong app:
- Dashboard **nghiên cứu xu hướng thị trường / hashtag / âm nhạc**.
- So sánh performance các hashtag/campaign, nhưng **không gắn với tài khoản user riêng lẻ**.

### 4.2. Query comment công khai cho 1 video – `/v2/research/video/comment/list/`

- Yêu cầu scope: `research.data.basic`.
- HTTP Method: `POST`.
- Query param: `fields` – danh sách field trong Comment Object (ví dụ: `id,video_id,text,like_count,reply_count,parent_comment_id,create_time`).
- Body:
  - `video_id`: ID video cần lấy comment.
  - `max_count`: số comment muốn lấy (default 10, tối đa 100, tổng tối đa 1000 comment / video qua phân trang).
  - `cursor`: phân trang.

- Response:
  - `comments[]`: mỗi comment gồm `id`, `text`, `video_id`, `parent_comment_id`, `like_count`, `reply_count`, `create_time`.
  - `has_more`, `cursor`.

Lưu ý:
- TikTok **redact PII** trong comment (số điện thoại, email…) → text được mask.

Use case trong app:
- Trang **research** hiển thị comment mẫu cho một video hot.
- Phân tích sentiment / chủ đề, nhưng **không phải để trả lời comment thay user**.

---

## 5. Data Portability API – Xuất dữ liệu người dùng

> Đây là API nhạy cảm, dành cho **quyền dữ liệu cá nhân của user** (GDPR, privacy…). Mọi flow đều cần consent rõ ràng.

### 5.1. Quy trình xin quyền & sản phẩm bắt buộc

Để dùng Data Portability API, app cần:

1. Thêm **product Data Portability API** vào app.
2. Thêm **Login Kit** và **Webhooks** vào app (bắt buộc).
3. Trong màn hình Data Portability API → bấm **View scopes** → **Apply**.
4. Điền Application form chi tiết use case, phạm vi dữ liệu cần, UX flow mockup,…
5. Chờ duyệt (thường 3–4 tuần). Sau khi được duyệt, chọn scope cụ thể để gắn vào app.
6. Điền đầy đủ thông tin app, Login Kit, Webhooks rồi **Submit for review**.

### 5.2. Nhóm scope `portability.*`

- `portability.all.single` / `.ongoing`: xuất **toàn bộ** dữ liệu user một lần / liên tục.
- `portability.postsandprofile.single` / `.ongoing`: chỉ posts + profile.
- `portability.activity.single` / `.ongoing`: activity (lượt view, tương tác...).
- `portability.directmessages.single` / `.ongoing`: direct messages.

- `.single`: mỗi lần request xuất ra một gói dữ liệu.
- `.ongoing`: cho phép request nhiều lần, mỗi lần sẽ trả full dataset cho scope đó.

### 5.3. Vòng đời một yêu cầu data

1. **Request data** – BE gọi `Add Data Request` với category tương ứng (`all_data`, `activity`, `video`, `profile`, `direct_message`), nếu user chưa cấp scope phù hợp → lỗi.
2. (Tuỳ chọn) **Check status** – gọi `Check Status of Data Request` để xem tiến độ.
3. (Tuỳ chọn) **Cancel request** – gọi `Cancel Data Request` nếu cần huỷ.
4. Khi dữ liệu sẵn sàng:
   - TikTok gửi **webhook** tới callback URL đã cấu hình.
5. BE gọi API **Download** để tải dữ liệu (dữ liệu chỉ giữ lại ~4 ngày).

> Với app hiện tại, Data Portability chủ yếu là **use case compliance**: cho phép user export data TikTok của riêng họ nếu sau này bạn muốn hỗ trợ.

---

## 6. Sandbox – Môi trường test an toàn

### 6.1. Mục đích

- Sandbox cho phép:
  - Test Login Kit, flows config sản phẩm.
  - Dùng nhiều cấu hình khác nhau mà **không ảnh hưởng app Live**.
- Một app có thể có tối đa **5 sandbox**.

> Lưu ý: **Sandbox không hỗ trợ Content Posting API cho public videos** và **không hỗ trợ Data Portability API**.

### 6.2. Tạo sandbox

1. Vào **Manage apps** → chọn app hoặc **Connect an app**.
2. Trên trang app, bật toggle sang **Sandbox**.
3. Bấm **Create Sandbox**, đặt tên, có thể clone config từ production/draft khác.
4. Cấu hình App details, products trong sandbox.
5. Bấm **Apply changes** để lưu.

### 6.3. Target users

- Bạn có thể thêm tới **10 tài khoản TikTok** làm target user của sandbox:
  - Vào phần **Sandbox settings** → **Add account** → login TikTok.
  - User phải đồng ý TikTok Developer Terms.
- Có thể authorize target users với Login Kit như bình thường.

### 6.4. Import sandbox → production draft

- Khi hài lòng với cấu hình sandbox, bạn có thể **Import** config sang **Draft** ở chế độ Production.
- Sau đó submit app từ Draft đó để review.

---

## 7. Webhooks – Push sự kiện từ TikTok về app

### 7.1. Tổng quan

- Webhook là **subscription** mà TikTok sẽ gọi tới **callback URL** của app khi có sự kiện.
- Payload được gửi qua **HTTPS POST** với JSON body.
- Dùng cho:
  - Thông báo **Data Portability export đã sẵn sàng**.
  - Trong tương lai, có thể có thêm event type khác (tuỳ sản phẩm).

### 7.2. Yêu cầu kỹ thuật

- Callback URL phải:
  - Dùng HTTPS.
  - **Phản hồi HTTP 200** ngay lập tức để xác nhận đã nhận event.
- Nếu không trả 200:
  - TikTok sẽ retry với **exponential backoff** trong tối đa ~72 giờ.
  - Sau 72 giờ, event bị bỏ.
- TikTok đảm bảo **"at least once delivery"** → BE phải xử lý idempotent (chống xử lý trùng event).

Use case trong app:
- BE triển khai endpoint `/api/webhooks/tiktok`:
  - Validate signature (nếu có), validate source.
  - Parse event type.
  - Cập nhật DB / queue job xử lý.
  - Luôn trả `200 OK` nhanh.

---

## 8. Rate limit – Thiết kế client an toàn

### 8.1. Giới hạn mặc định (ví dụ API v2)

Theo doc rate limit:

- `/v2/user/info/` – **600 request / phút**.
- `/v2/video/query/` – **600 request / phút**.
- `/v2/video/list/` – **600 request / phút**.

Tính trên **sliding window 1 phút**. Nếu vượt quá → TikTok trả HTTP `429` + error `rate_limit_exceeded`.

Nếu cần limit cao hơn → phải gửi yêu cầu qua Support page; TikTok sẽ review và có thể nâng.

### 8.2. Chiến lược trong app

- Cần một lớp **rate-limit & retry** chung:
  - Throttling theo người dùng / theo app.
  - Backoff khi gặp `429` (ví dụ exponential backoff, jitter).
- Log đầy đủ request TikTok (endpoint, status code, error code) để debug.
- Với Research API (có thể query nhiều video/comment):
  - Hạn chế tần suất query theo user.
  - Batch query hợp lý (tối ưu `fields`, `max_count`).

---

## 9. Developer Guidelines – Những gì TikTok kỳ vọng ở ứng dụng

TikTok có **Developer Guidelines** với các nhóm chính:

### 9.1. App review process & submission

- App muốn dùng APIs/SDKs ở chế độ **Live** đều phải **review**.
- Yêu cầu:
  - App phải **chạy được** trong quá trình review, cung cấp tài khoản demo miễn phí nếu được yêu cầu.
  - Với bản beta/dev/test nên dùng **Sandbox**.
  - Xác minh sở hữu URL (Privacy Policy, Terms of Service…) qua **URL verification**.
  - Không có timeline đảm bảo; nên tính thời gian review vào kế hoạch.

### 9.2. Developer Principles

- **Provide great experiences**: app phải mang lại giá trị rõ ràng cho user TikTok và được maintain.
- **Build awesome interfaces**: UI rõ ràng, dễ hiểu, quan tâm đến accessibility & localization.
- **Be reliable**: tránh downtime, timeouts; fix bug nhanh, đặc biệt các vấn đề security, privacy.
- **Be trustworthy**:
  - Minh bạch với user về việc bạn dùng dữ liệu TikTok như thế nào.
  - Không giả mạo là sản phẩm chính thức của TikTok.
  - Tuân thủ branding requirements.
  - Bảo vệ PII, không share dữ liệu user nếu không có consent.

### 9.3. TikTok Integration Maintenance Requirements

- Phải **phản hồi communications** từ TikTok kịp thời (đặc biệt về security/privacy/compliance).
- TikTok có thể deprecate API/SDK; bạn phải cập nhật integration sớm.
- Khi có thay đổi breaking, cần migrate để không làm hỏng UI/flow người dùng.
- **Tôn trọng rate limit**; không dùng API để tấn công / spam.

---

## 10. Mapping với app hiện tại

### 10.1. Những gì nên làm ngay (Content Posting + Login)

- **Connect account TikTok**:
  - Thêm hỗ trợ TikTok trong bảng social accounts (lưu `open_id`, `access_token`, `refresh_token`, scopes).
  - UI cho phép user kết nối / ngắt kết nối.

- **Create post**:
  - Video post: dùng Content Posting Video Direct Post.
  - Photo post: dùng Content Posting Photo Post.
  - Lưu metadata & `publish_id` trong DB để hiển thị trong dashboard.

- **Display / Embed**:
  - Dùng Display API / embed code để xem lại video trên web.

### 10.2. Những gì có thể cân nhắc ở phase sau

- **Research API**:
  - Dùng để build màn hình “TikTok Trends / Research”: phân tích hashtag, topic, bài hot.
  - Không dùng để show analytics riêng của từng user.

- **Data Portability API**:
  - Nếu sau này bạn muốn hỗ trợ user export data TikTok (compliance), có thể xin quyền và build flow riêng.

- **Webhooks**:
  - Hiện tại chủ yếu dùng cho Data Portability; có thể mở rộng nếu TikTok thêm event.

### 10.3. Những gì không nên hứa với user (vì API không hỗ trợ)

- Không hứa **sửa/xoá/ẩn/share/save** bài TikTok từ app.
- Không hứa **đồng bộ 100% lịch sử bài** TikTok về app.
- Không hứa **trả lời comment, quản lý like/follow** trực tiếp qua API.
- Không hứa **update profile** TikTok từ app.

---

## 11. Gợi ý cấu trúc trong clean architecture backend

- Thêm namespace `services/platforms/tiktok/` với các service:
  - `tiktok.auth.service.ts` – Login Kit (authorize, token exchange, refresh, revoke).
  - `tiktok.posts.service.ts` – wrap các endpoint Content Posting (video/photo/status).
  - `tiktok.creator.service.ts` – Query Creator Info, user.info.*.
  - `tiktok.research.service.ts` – wrap `/v2/research/video/query/` & `/v2/research/video/comment/list/`.
  - `tiktok.portability.service.ts` – Add Data Request, Check Status, Download.
  - `tiktok.webhooks.handler.ts` – xử lý webhook payload.

- Handler/orchestrator:
  - Mở rộng `posts.handler.ts` để nhận thêm platform `tiktok`.
  - Tách rõ responsibility: controller → handler → tiktok.*.service.

- Controllers/Routes:
  - `POST /api/tiktok/posts` – tạo video/photo post.
  - `GET /api/tiktok/posts/:id/status` – status (qua publish_id).
  - `GET /api/tiktok/research/videos` – proxy filter cơ bản tới Research API (nếu được duyệt).

> TL;DR: TikTok Platform cung cấp **khả năng mạnh về Login + Content Posting + Research + Data Portability**, nhưng với rất nhiều giới hạn & yêu cầu review. App của bạn nên coi TikTok là **kênh push nội dung + kênh research công khai**, không phải full CRM quản lý mọi hành động trên TikTok.
