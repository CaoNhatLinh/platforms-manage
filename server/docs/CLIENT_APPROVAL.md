
# 🏢 Bối cảnh (chốt lại cho đúng)

* **Công ty bạn** : cung cấp **nền tảng đăng bài / auto-share / RSS / approval**
* **Khách hàng của bạn** : nhiều **công ty nhỏ (Client Company)**
* Mỗi công ty nhỏ:
  * Hoạt động **độc lập hoàn toàn**
  * Không nhìn thấy dữ liệu của công ty khác
  * Tự quản lý nhân sự, quy trình duyệt bài nội bộ

👉 Đây là  **multi-tenant SaaS** , tenant = company.

---

# 👥 Vai trò trong MỖI công ty

*(Có thể rename theo UI)*

* **Member**

  → Tạo bài, chỉnh sửa bài, chat trao đổi
* **Reviewer / Manager**

  → Xem, chỉnh sửa, yêu cầu sửa, duyệt
* **Admin / Owner**

  → Toàn quyền: duyệt, lên lịch, publish, cấu hình RSS, approval flow

> ⚠️ Quan trọng:  **Chat là chung cho tất cả thành viên trong công ty** , không giới hạn chỉ quản lý.

---

# 🔄 Workflow bài đăng (đã bỏ Draft, dùng Pending)

## 1️⃣ Tạo bài viết

* Member tạo bài mới
* Điền:
  * Nội dung
  * Media
  * Kênh đăng (FB, X, LinkedIn, RSS…)
  * Có thể bật/tắt auto-share
* Lưu → bài có trạng thái:

### 🟡 **Pending**

> Bài đang chờ duyệt, chưa thể publish

---

## 2️⃣ Collaboration & Chat nội bộ (trọng tâm)

Mỗi bài **có 1 khu vực chat riêng**

### Trong chat, mọi thành viên công ty có thể:

* 💬 Nhắn tin
* 📝 Góp ý nội dung
* 📎 Gắn link / asset
* 🏷 Mention người khác (`@abc`)
* 💡 Đề xuất chỉnh sửa

### Ví dụ:

> “@Linh chỉnh lại headline cho bớt sales nhé”
>
> “Ảnh này nên đổi sang bản brand mới”

👉 Chat **không phân cấp** – nhưng hành động thì có phân quyền.

---

## 3️⃣ Yêu cầu chỉnh sửa (Review loop)

* Reviewer / Manager có thể:
  * Chỉnh sửa trực tiếp nội dung
  * Hoặc gửi feedback trong chat
* Member cập nhật lại bài

📌 Trạng thái **vẫn là Pending** cho đến khi được duyệt

---

## 4️⃣ Duyệt bài (Approval)

Chỉ **Reviewer / Admin / Owner** có quyền:

* ✅ **Approve & Publish ngay**
* 📅 **Approve & Schedule**
* ❌ **Reject** (kèm lý do trong chat)

> Khi Reject → bài vẫn ở Pending, kèm note lý do

---

## 5️⃣ Publish / Schedule

Sau khi được duyệt:

* Bài chuyển sang:
  * 🟢 **Published** (đã đăng)
  * 🕒 **Scheduled** (chờ thời gian đăng)

Hệ thống tự động:

* Đẩy lên social
* Auto-share từ RSS (nếu bật)
* Log lại ai duyệt, ai chỉnh, ai publish

---

# 🔐 Isolation giữa các công ty (rất quan trọng)

* Mỗi công ty:
  * Có **workspace riêng**
  * Có **user, bài viết, chat, RSS riêng**
* Không thể:
  * Chat chéo
  * Xem bài chéo
  * Dùng RSS của công ty khác

👉 Chuẩn SaaS: **Company-scoped data**

---

# 🧠 Tổng kết ngắn gọn (để dùng giải thích cho team / investor)

> “Mỗi công ty sử dụng hệ thống như một workspace riêng.
>
> Nhân viên tạo bài → cả team trao đổi trong chat → quản lý duyệt → bài mới được đăng hoặc lên lịch.
>
> Mọi thứ minh bạch, có lịch sử, không trùng dữ liệu giữa các công ty.”
>
>
> # 1️⃣ UI copy cho trạng thái bài đăng
>
>> Tone: rõ ràng – trung tính – không gây áp lực – phù hợp B2B
>>
>
> ---
>
> ## 🟡 Pending — Chờ duyệt
>
> ### Badge / Status label
>
> **Pending approval**
>
> ### Tooltip / Helper text
>
>> Bài viết đang chờ được duyệt.
>>
>> Bạn và các thành viên khác có thể chỉnh sửa và trao đổi trong phần chat.
>>
>
> ### Empty approval state (sidebar)
>
>> Chưa được duyệt
>>
>> Bài viết cần được reviewer hoặc admin phê duyệt trước khi đăng.
>>
>
> ### CTA (theo role)
>
> * **Member** :
>
>   `Update content` · `Reply in chat`
>
> * **Reviewer / Admin** :
>
>   `Approve` · `Request changes` · `Reject`
>
> ---
>
> ## 🟢 Approved — Đã duyệt
>
>> (Trạng thái trung gian, thường chỉ thấy rất ngắn)
>>
>
> ### Badge / Status label
>
> **Approved**
>
> ### Helper text
>
>> Bài viết đã được duyệt và sẵn sàng để đăng hoặc lên lịch.
>>
>
> ### Approval summary
>
>> Approved by **{{name}}** · {{time}}
>>
>
> ### CTA
>
> * `Publish now`
> * `Schedule`
> * `Edit before publishing`
>
>> ⚠️ Nếu chỉnh sửa sau khi approved → tự động quay lại **Pending**
>>
>
> ---
>
> ## 🔴 Rejected — Bị từ chối
>
> ### Badge / Status label
>
> **Changes requested**
>
> *(UX tip: dùng wording mềm, tránh “Rejected” quá nặng)*
>
> ### Helper text
>
>> Bài viết cần chỉnh sửa trước khi có thể được duyệt lại.
>>
>
> ### Rejection reason (auto quote)
>
>> **Feedback from {{name}}**
>>
>> “{{reason}}”
>>
>
> ### CTA
>
> * `Edit content`
> * `Reply in chat`
> * `Resubmit for approval`
>
> ---
>
> # 2️⃣ State diagram (FSM) cho Post
>
> Viết ở mức  **PM / dev đều hiểu** , không hardcore.
>
> <pre class="overflow-visible! px-0!" data-start="1594" data-end="2485"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary" bis_skin_checked="1"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]" bis_skin_checked="1"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2" bis_skin_checked="1"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs" bis_skin_checked="1"></div></div></div><div class="overflow-y-auto p-4" dir="ltr" bis_skin_checked="1"><code class="whitespace-pre!"><span><span>            ┌──────────────┐
>             │              │
>             │   Pending    │◄───────────────┐
>             │              │                │
>             └──────┬───────┘                │
>                    │                        │
>         Approve    │                        │ Edit after
>                    ▼                        │ approval
>             ┌──────────────┐                │
>             │              │                │
>             │   Approved   │───────────────┘
>             │              │
>             └──────┬───────┘
>                    │
>      Publish now    │     Schedule
>                    ▼
>             ┌──────────────┐
>             │              │
>             │  Published   │
>             │              │
>             └──────────────┘
>
>
> From Pending:
> </span><span>-</span><span> Request changes → stay Pending
> </span><span>-</span><span> Reject → Rejected
>
> From Rejected:
> </span><span>-</span><span> Edit & resubmit → Pending
> </span></span></code></div></div></pre>
>
> ### Key rules (để dev implement đúng):
>
> * ❌ Không thể publish nếu chưa Approved
> * ✏️ Bất kỳ edit nào sau Approved → quay lại Pending
> * 💬 Chat không đổi state
> * 📜 Mọi transition đều được log (audit)
>
> ---
>
> # 3️⃣ 🎨 UX layout gợi ý
>
> **Editor | Chat | Approval Sidebar**
>
>> Mục tiêu:
>>
>> * Không làm editor bị ngợp
>> * Chat luôn thấy → giảm ping ngoài app
>> * Approval rõ ràng, không nhầm trạng thái
>>
>
> ---
>
> ## 🧱 Layout tổng thể (Desktop)
>
> <pre class="overflow-visible! px-0!" data-start="2928" data-end="3617"><div class="contain-inline-size rounded-2xl corner-superellipse/1.1 relative bg-token-sidebar-surface-primary" bis_skin_checked="1"><div class="sticky top-[calc(var(--sticky-padding-top)+9*var(--spacing))]" bis_skin_checked="1"><div class="absolute end-0 bottom-0 flex h-9 items-center pe-2" bis_skin_checked="1"><div class="bg-token-bg-elevated-secondary text-token-text-secondary flex items-center gap-4 rounded-sm px-2 font-sans text-xs" bis_skin_checked="1"></div></div></div><div class="overflow-y-auto p-4" dir="ltr" bis_skin_checked="1"><code class="whitespace-pre!"><span><span>┌───────────────────────────────────────────────────────────┐
> │ </span><span>Header</span><span>:</span><span></span><span>Post</span><span></span><span>title</span><span> · </span><span>Status</span><span></span><span>badge</span><span> · </span><span>Last</span><span></span><span>updated</span><span>           │
> ├───────────────┬───────────────────────┬───────────────────┤
> │               │                       │                   │
> │   ✍️ </span><span>Editor</span><span>   │        💬 </span><span>Chat</span><span>        │   ✅ </span><span>Approval</span><span>     │
> │               │                       │                   │
> │   </span><span>Content</span><span>     │   </span><span>Threaded</span><span></span><span>comments</span><span>   │   </span><span>Status</span><span>          │
> │   </span><span>Media</span><span>       │   </span><span>Mentions</span><span>            │   </span><span>Approver</span><span>        │
> │   </span><span>Preview</span><span>     │   </span><span>History</span><span>             │   </span><span>Actions</span><span>         │
> │               │                       │                   │
> └───────────────┴───────────────────────┴───────────────────┘
> </span></span></code></div></div></pre>
>
> ---
>
> ## ✍️ Editor (trái – lớn nhất)
>
> * Focus chính: nội dung
> * Inline hint nếu:
>   * Bài đang Pending
>   * Có feedback chưa xử lý
>
> 💡 UX tip:
>
>> Khi có feedback mới → highlight đoạn liên quan (optional sau)
>>
>
> ---
>
> ## 💬 Chat (giữa)
>
> * Sticky theo bài (1 post = 1 thread)
> * Có:
>   * Avatar
>   * Role tag nhỏ (Admin / Reviewer)
>   * Timestamp
> * Support:
>   * `@mention`
>   * Quote feedback
>
> 🧠 Microcopy gợi ý (input placeholder):
>
>> Gửi góp ý hoặc trao đổi với team…
>>
>
> ---
>
> ## ✅ Approval Sidebar (phải)
>
> ### Luôn hiển thị:
>
> * Status hiện tại
> * Người duyệt gần nhất
> * Thời gian
>
> ### Theo trạng thái:
>
> #### Pending
>
> * `Approve`
> * `Request changes`
> * `Reject`
>
> #### Approved
>
> * `Publish now`
> * `Schedule`
> * `Edit`
>
> #### Rejected
>
> * Feedback box (readonly)
> * `Edit & resubmit`
>
> ---
>
> ## 🔥 UX detail nhỏ nhưng “ăn tiền”
>
> * Status badge luôn sticky trên header
> * Approval action require confirm
> * Reject bắt buộc nhập lý do
> * Schedule chỉ hiện sau Approved
> * Mobile → Chat collapse mặc định
