const INTENT_KEYWORDS = {
  DISCOUNT_OFFER: [
    'giảm giá',
    'ưu đãi',
    'deal',
    'discount',
    'free ship',
    'freeship',
    'mua 1 tặng 1',
    'buy 1 get 1',
    'khuyến mãi',
    'sale',
    'off',
    'chỉ còn',
    'hạn cuối',
    'giới hạn',
    'voucher',
    'coupon',
    'tặng kèm',
  ],
  EVENT_ANNOUNCEMENT: [
    'hội thảo',
    'workshop',
    'webinar',
    'sự kiện',
    'event',
    'buổi ra mắt',
    'launch',
    'đăng ký',
    'register',
    'thời gian',
    'địa điểm',
    'link tham dự',
    'khai trương',
    'grand opening',
  ],
  RECRUITMENT: [
    'tuyển dụng',
    'hiring',
    'cần tìm',
    'việc làm',
    'job',
    'ứng tuyển',
    'apply',
    'lương',
    'salary',
    'join team',
    'cơ hội nghề nghiệp',
    'career',
    'đồng đội',
  ],
  GENERAL_ANNOUNCEMENT: [
    'thông báo',
    'announcement',
    'lưu ý',
    'note',
    'cảnh báo',
    'thay đổi lịch',
    'sắp tới',
    'coming soon',
    'update',
    'cập nhật',
    'nghỉ lễ',
    'holiday',
  ],
  PRODUCT_SERVICE_PROMO: [
    'sản phẩm',
    'product',
    'dịch vụ',
    'service',
    'công nghệ',
    'giải pháp',
    'chất lượng',
    'review',
    'experience',
    'trải nghiệm',
    'mới',
    'new',
    'best seller',
  ],
} as const;

type IntentType = keyof typeof INTENT_KEYWORDS;

const INTENT_RULES: Record<IntentType, string> = {
  DISCOUNT_OFFER: `
[Intent Rules: DISCOUNT_OFFER]
- **MUST** highlight the discount percentage or value clearly.
- Create strong **Urgency** (use words like: 'Chỉ còn', 'Giới hạn', 'Limited time', 'Ending soon').
- Emphasize the benefit (what they save/get).
- Include a specific, strong financial call-to-action (e.g., "MUA NGAY!", "Order Now!", "Claim Deal").
`,
  EVENT_ANNOUNCEMENT: `
[Intent Rules: EVENT_ANNOUNCEMENT]
- Ensure the output includes: **Date, Time, and Location/Link** of the event clearly.
- Focus on the **Value** or **Key Takeaways** for attendees (Why should they come?).
- Create excitement and anticipation.
- CTA should focus on registration/attendance (e.g., "Register now", "Save the date").
`,
  RECRUITMENT: `
[Intent Rules: RECRUITMENT]
- Highlight the **Benefits** and **Culture** of working with the company.
- Be clear about the role and key requirements.
- Tone should be professional yet inviting.
- CTA must be clear on how to apply (e.g., "Inbox CV", "Apply via link").
`,
  GENERAL_ANNOUNCEMENT: `
[Intent Rules: GENERAL_ANNOUNCEMENT]
- Be **Clear** and **Concise**. Get straight to the point.
- Use formatting (bullet points) to make important info stand out.
- Tone should be informative and helpful.
`,
  PRODUCT_SERVICE_PROMO: `
[Intent Rules: PRODUCT_SERVICE_PROMO]
- Focus on **Features** and **Benefits** (Problem -> Solution).
- Use sensory or descriptive language to make it appealing.
- Highlight what makes it unique (USP).
- CTA should encourage trial or purchase.
`,
};

const detectIntent = (text: string): IntentType | null => {
  const lowerText = text.toLowerCase();

  for (const [intent, keywords] of Object.entries(INTENT_KEYWORDS)) {
    if (keywords.some((keyword) => lowerText.includes(keyword.toLowerCase()))) {
      return intent as IntentType;
    }
  }

  return null;
};

export { INTENT_KEYWORDS, INTENT_RULES, IntentType, detectIntent };
