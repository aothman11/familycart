# FamilyCart 🛒

تطبيق قوائم تسوق عائلية تعاوني مع مزامنة فورية وتوصيات ذكية.

---

## خطوات التشغيل

### ١ — استنساخ المشروع
```bash
git clone https://github.com/your-username/familycart.git
cd familycart
npm install
```

### ٢ — إعداد Supabase
1. أنشئ مشروعاً جديداً على [supabase.com](https://supabase.com)
2. افتح **SQL Editor** وشغّل محتوى `supabase/client.ts` (قسم `SCHEMA_SQL`)
3. فعّل **Authentication → Email** من لوحة التحكم

### ٣ — متغيرات البيئة
```bash
cp .env.local.example .env.local
# عدّل القيم بمفاتيحك الحقيقية
```

| المتغير | من أين تحصل عليه |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Settings → API |
| `ANTHROPIC_API_KEY` | console.anthropic.com |

### ٤ — تشغيل المشروع
```bash
npm run dev
# افتح http://localhost:3000
```

### ٥ — النشر على Vercel
```bash
npm i -g vercel
vercel
# أضف المتغيرات في Vercel Dashboard → Settings → Environment Variables
```

---

## هيكل الملفات

```
familycart/
├── app/
│   ├── api/
│   │   └── recommendations/route.ts   ← Claude API (سري)
│   ├── (auth)/                         ← صفحات تسجيل الدخول
│   └── (app)/
│       ├── dashboard/                  ← الصفحة الرئيسية
│       └── list/
│           └── ListScreen.tsx          ← شاشة القائمة
├── hooks/
│   └── useRealtimeList.ts             ← WebSocket hook
├── supabase/
│   ├── client.ts                      ← Supabase browser client + SQL
│   └── server.ts                      ← Supabase server client
├── types/index.ts                     ← TypeScript types
└── middleware.ts                      ← حماية المسارات
```

---

## الميزات المنفذة

- [x] قوائم تعاونية مع Real-Time WebSocket
- [x] Optimistic UI — تشطيب العناصر فوري
- [x] Row Level Security — كل عائلة ترى بياناتها فقط
- [x] API توصيات ذكية عبر Claude
- [x] حماية المسارات بـ Middleware

## الميزات القادمة

- [ ] صفحة تصوير الفاتورة (Claude Vision)
- [ ] تتبع المصروفات الشهري
- [ ] PWA + Offline (IndexedDB + Service Worker)
- [ ] مسح الباركود
