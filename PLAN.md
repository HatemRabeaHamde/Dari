# Dari — الخطة المحدثة (NestJS + Next.js + Expo على VPS) · 10 أسابيع كحد أقصى

مبنية على ~50 شاشة في Figma (Final design · Web 1400).

---

## 1. الفكرة باختصار

منصة عقارات مغربية لعملاء في أوروبا. كل التواصل عبر مستشار (WhatsApp أو إيميل أو مكالمة محجوزة). 4 خطوط: **Buy** (جاهز) · **Off-plan** (وحدات مشاريع جديدة) · **Build** (عروض أسعار من شركاء) · **Sell**. 3 أدوار: Client / Partner / Staff.

قواعد ثابتة من التصميم:
- طلب عروض الأسعار بدون حساب؛ الحجز والمعاينة بحساب.
- دخول بكود WhatsApp + Google + Apple (بدون باسورد).
- العميل والـ Partner لا يشوفوا أرقام بعض.
- العنوان الدقيق بعد طلب زيارة.
- الأسعار EUR مع MAD تقريبي؛ 6 لغات (EN FR NL DE AR Darija-RTL).
- عربون Off-plan 10%، إلغاء مجاني 14 يوم، الدفعات تحويل بنكي يؤكدها الـ admin يدوياً.
- مستندات خاصة. تعديلات العميل على الإعلان تُراجع قبل النشر.

---

## 2. الـ Stack (قرار نهائي)

| الطبقة | الاختيار | السبب |
|---|---|---|
| Web | **Next.js** (App Router) + Tailwind + next-intl (RTL) | SEO وسرعة |
| Mobile | **Expo (React Native)** — بعد الـ MVP | يشارك الـ types مع الباقي |
| Backend | **NestJS** + REST + **Socket.IO** (للشات لاحقاً) | لغة واحدة + real-time جاهز |
| DB | PostgreSQL + **Prisma** | |
| Jobs | Redis + BullMQ | تذكيرات، إشعارات |
| Files | Cloudflare R2 (public + private بـ signed URLs) | القرص صغير |
| Admin | route group `/admin` داخل Next (TanStack Table + shadcn) | |
| Booking | **Cal.com Cloud** + Webhook للـ API | حجز اجتماعات بأقل مجهود |
| Contact | WhatsApp (`wa.me` + Cloud API) + Email (Resend) | |
| Repo | pnpm + Turborepo: `apps/web` `apps/api` `apps/mobile` `packages/shared` (zod schemas + types) | |

### الاستضافة: Hostinger KVM 2 (2 vCPU · 8GB · 100GB)
```
Cloudflare (DNS/CDN/WAF) → Caddy (HTTPS + WebSocket)
   ├─ web (Next standalone)  ~0.5GB
   ├─ api (NestJS)           ~0.5GB
   ├─ worker (BullMQ)        ~0.3GB
   ├─ postgres               ~1–1.5GB
   └─ redis                  ~0.2GB
```
- البناء في **GitHub Actions** → GHCR → `docker compose pull && up -d` على السيرفر.
- `mem_limit` لكل container + swap 2GB + backup يومي مشفر للـ DB على R2 + snapshot أسبوعي.
- SSH keys فقط، `ufw` (22/80/443)، `fail2ban`، Postgres/Redis مقفولين للخارج.
- Cal.com ليس على السيرفر (يستخدم Cloud). ترقية KVM 4 عند الحاجة.
- Sentry + UptimeRobot.

---

## 3. استراتيجية الـ MVP (للتسويق أولاً، وبعدين نكمل بالترتيب)

**نطلع بسرعة بنسخة تسويقية شغالة، ونبني الباقي phase بعد phase بدل ما نبني كل الشاشات مرة واحدة.**

### MVP التسويقي (ينزل نهاية أسبوع 4)
- **Home** + Services menu + Language/Currency.
- **Properties:** قائمة + فلاتر + خريطة + صفحة عقار.
- **Off-plan:** قائمة المشاريع + صفحة مشروع (الوحدات والخطة والتقدم، للعرض فقط).
- **Services:** عرض الخدمات + فورم طلب عروض (يدخل `leads`، بدون حساب).
- **Sell:** فورم "ابعت عقارك" → `leads`.
- **About / Contact / Become a partner** (فورم).
- **التواصل:** زر WhatsApp برسالة فيها مرجع العقار + إيميل + **حجز اجتماع بـ Cal.com**.
- **Admin بسيط:** إدارة Properties وProjects/Units ومشاهدة Leads والاجتماعات.
- SEO + Analytics + EN/FR أولاً (باقي اللغات تتزاد بعد).

### مش في الـ MVP (يتبني بعده بالترتيب)
تسجيل الدخول والحساب، حجز المعاينة، حجز الوحدة والدفعات، المستندات، دورة عروض الأسعار مع الـ Partners، البيع/إعادة البيع، الإشعارات، الشات والموبايل.
أي زر محتاج حساب يظهر "تواصل معنا" لحد ما يتفعّل.

---

## 4. الخطوة الأولى: التواصل + حجز الاجتماع

- **زر WhatsApp** برسالة جاهزة تحمل مرجع العقار/المشروع (`wa.me`).
- **فورم إيميل/Contact** → جدول `leads` + إشعار للمستشار.
- **حجز اجتماع (Video call 20 دقيقة):** Cal.com Cloud مدمج كـ embed بألوان Dari. كل advisor عنده Event Type وتقويمه Google. Webhook `BOOKING_CREATED/CANCELLED` → `/webhooks/cal` → جدول `meetings` مربوط بالـ lead/العقار.
- **المناطق الزمنية:** تخزين UTC وعرض بتوقيت العميل (العميل أوروبا، المستشار المغرب).
- تأكيد وتذكير عبر إيميل (Cal.com) + WhatsApp (من الـ API لاحقاً).

---

## 5. نموذج البيانات

**هوية:** `users` (whatsapp unique, name, email?, country, city, locale, currency, role), `social_accounts`, `otp_codes`, `staff_profiles`, `partners`, `leads` (زوار بدون حساب → يندمجوا عند التسجيل)

**عقارات:** `properties` (ref, title/desc i18n, type, city, district, lat/lng, price_eur, beds, baths, area, plot, features[], status, owner_id?, advisor_id, checks), `property_media`, `cities`, `collections`, `price_history`, `saved_properties`, `viewings`

**Off-plan:** `developers`, `projects` (delivery, progress_pct, video, deposit_pct), `units` (code, type, size, floor, view, price, status), `payment_plan_steps`, `progress_updates`, `reservations`, `instalments`, `resale_requests`

**خدمات:** `service_categories`, `services`, `quote_requests`, `quote_request_services`, `quote_dispatches`, `quotes`, `build_projects` + `milestones`

**بيع:** `sell_requests`, `property_change_requests`

**مشترك:** `meetings` (Cal booking), `documents` (private، status، expires_at), `notifications`, `contact_messages`, `partner_applications`, `calculator_estimates`, `fx_rates`, `activity_log`
**لاحقاً (شات):** `conversations`, `messages`, `device_tokens`

---

## 6. الـ API (مجموعات)

[خطة المصادقة والصلاحيات](./AUTH-PLAN.md)

- **Public:** `/properties` (فلاتر+bbox+sort) · `/properties/:ref` · `/projects` · `/projects/:slug` (units, plan, progress) · `/collections` · `/cities` · `/services` · `/settings` · `/calculator/estimate` · `POST /leads` `/contact` `/sell-requests` `/quote-requests` `/partner-applications` `/alerts` · `POST /webhooks/cal`
- **Auth:** `/auth/otp/request|verify` · `/auth/social/:provider` · `/auth/register` · `/auth/logout`
- **Client:** `/me` · viewings · save · reservations (+cancel 14 يوم) · instalments + statement PDF · listings (edit→change request / pause / delete) · resale · quote-requests + مقارنة + choose · documents · notifications
- **Partner:** requests · decline · send quote · milestones · documents
- **Admin:** CRUD لكل الموارد + approve/ask-again للمستندات + mark-paid + assign advisor
- **Jobs:** تذكير دفعات (T-30/T-7/due/late) · انتهاء مستندات · تأخر تحديث تقدم المشروع · FX يومي

---

## 7. خريطة الفرونت

| Route | الشاشات |
|---|---|
| `/` | 1.1 (+Darija) |
| `/properties` + map | 1.4, 1.4b |
| `/properties/[ref]` | 1.5, 1.6, 1.7 |
| `/off-plan`, `/off-plan/[slug]` | 2.1, 2.2 |
| `/off-plan/[slug]/reserve` | 2.3, 2.4, 2.5 |
| `/services` | 3.1–3.4 |
| `/sell` | 5.1, 5.5 |
| `/about` `/contact` `/partners/apply` | 5.2–5.4, 5.6, 5.7 |
| `/login` `/signup` | 4.1–4.3, 4b.1–4b.4 |
| `/account` | 4.4, 4.5, 4b.5, 6.1, 6.1a/b/c |
| `/partner` | 6.2, 6.3 |
| `/admin/*` | 6.4–6.12 |

مكونات مشتركة: Header (1.2 Services menu, 1.3 Language/Currency)، PropertyCard، ProjectCard، PriceTag (EUR+MAD)، AdvisorCard، StatusBadge، NextSteps، DocumentUploader، PhoneInput، Stepper، ConfirmDialog.

---

## 7.1 موقع العقار والخرائط

الخرائط حقيقية: **MapLibre** مع بلاطات **OpenFreeMap** (مجانية، من غير مفتاح API، ومسموحة في الإنتاج)، بألوان Dari.

**1. إضافة أو تعديل عقار من لوحة الإدارة (شاشة 6.7):**
- خانة "الموقع" فيها بحث بالعنوان أو الحي، وخريطة يحط عليها الموظف دبوس ويسحبه للمكان المضبوط.
- لو العقار جاي من طلب بيع، الدبوس بيبدأ في المدينة اللي العميل كتبها.
- الإحداثيات المضبوطة (`lat` و`lng`) بتتحفظ في جدول `properties`، ومعاها العنوان الكامل كملاحظة داخلية للفريق.
- العقار ما يتنشرش من غير موقع، والموقع شرط زي العنوان والوصف.
- الـ API جاهز: `createPropertySchema` و`updatePropertySchema` بيقبلوا `lat` و`lng`. الناقص هو شاشة الإدارة نفسها.

**2. اللي بيشوفه الزائر (خصوصية المالك):**
- الـ API العام بيرجّع الإحداثيات **مقرّبة لحوالي 100 م** (3 أرقام عشرية). الإحداثيات المضبوطة ما بتوصلش المتصفح أبداً، وده متنفذ ومعاه تست.
- **قائمة العقارات وعرض الخريطة (1.4 و1.4b):** دبوس بالسعر على المكان التقريبي.
- **صفحة العقار (1.5):** خريطة فيها دايرة نصف قطرها حوالي 600 م حوالين المنطقة، مش دبوس. والنص تحتها: "العنوان المضبوط بيتقال قبل الزيارة".
- العنوان المضبوط بيتبعت للعميل من المستشار لما الزيارة تتأكد.

**3. بعدين:** تجميع الدبابيس المتقاربة لما العقارات تكتر، وخريطة لمواقع المشاريع الجديدة (Off-plan) بنفس الطريقة.

---

## 8. الـ Phases — 10 أسابيع (أسبوع لكل phase)

> تقدير لفريق صغير (1 FE + 1 BE). كل phase ينتهي بـ demo.

| # | الأسبوع | المحتوى | الناتج |
|---|---|---|---|
| **1** | 1 | **Hostinger setup:** تأمين الـ VPS (SSH keys، ufw، fail2ban، swap)، Docker + Caddy + HTTPS، الدومين وCloudflare، Postgres/Redis، backup يومي لـ R2، GitHub Actions → GHCR → deploy، staging، Sentry/Uptime. + monorepo وdesign tokens وi18n/RTL وPrisma أساسي. بدء طلب WhatsApp Business | بيئة شغالة + نشر آلي |
| **2** | 2 | Home + Properties (قائمة/فلاتر/خريطة/تفاصيل) بباك حقيقي: Properties، Cities، Media على R2، بحث + Admin للعقارات **مع اختيار موقع العقار على الخريطة** (انظر 7.1) | عرض عقارات حقيقي |
| **3** | 3 | Off-plan (Projects/Units/Plan/Progress) + Admin + Services/Sell/About/Partner (صفحات + فورمات → `leads`) + Contact + WhatsApp + Email + **Cal.com** (Embed + Webhook + `meetings`) | كل صفحات التسويق شغالة |
| **4** | 4 | 🚀 **إطلاق الـ MVP التسويقي:** SEO (sitemap, hreflang, structured data)، أداء، Analytics، EN/FR، بيانات حقيقية، اختبار + UAT | **الموقع على الهواء** |
| **5** | 5 | Auth: كود WhatsApp + Google/Apple، حساب العميل، Saved، حجز معاينة (viewings) | حسابات + معاينات |
| **6** | 6 | حجز وحدة Off-plan: Reservations، Instalments، Statement PDF، المستندات (private) + Admin Payments/Documents | حجز ومتابعة دفعات |
| **7** | 7 | Calculator + دورة عروض الأسعار: Partners، dispatch، Partner dashboard، مقارنة العروض | دورة Build |
| **8** | 8 | Sell كامل: My Dari (listings، تعديل بمراجعة، إيقاف/حذف)، Resale، Admin requests الموحّد | دورة Sell |
| **9** | 9 | Notifications (in-app/WhatsApp/email) + تذكيرات الدفعات والمستندات + لغات NL/DE/AR/Darija | إشعارات وكل اللغات |
| **10** | 10 | Hardening: اختبارات E2E (Playwright)، مراجعة أمان وصلاحيات، أداء، إغلاق ثغرات الشاشات المتبقية، إطلاق الإصدار الكامل | **إطلاق كامل** |

**بعد الأسبوع 10 (خارج النطاق):** الشات (Socket.IO) وتطبيق Expo — البنية جاهزة لهما.

**لو الوقت ضاق:** نؤجل Phase 7–8 (Quotes/Sell) لما بعد الإطلاق، لأنها الأقل ارتباطاً بالإيراد المباشر.

---

## 9. أسئلة مفتوحة

1. WhatsApp Cloud API الرسمي (templates + موافقة Meta) — نبدأ الطلب أسبوع 1.
2. الخريطة: Mapbox (مدفوع) أم MapLibre/OSM؟
3. الترجمة: مين يترجم 6 لغات؟ (ترجمة آلية + مراجعة؟)
4. بيانات أولية جاهزة للاستيراد (CSV/Excel)؟
5. Cal.com: هل يكفي جدول مستقل لكل advisor؟ والاجتماع فيديو فقط؟
6. الدومين وCloudflare.

## 10. المخاطر

- **صلاحيات الخصوصية** (عميل/Partner/Admin): اختبارات من اليوم الأول.
- **اعتماد Meta للـ WhatsApp templates:** يبدأ مبكراً، وfallback إيميل.
- **RTL/Darija:** CSS logical properties من البداية.
- **سيرفر واحد:** backups خارجية + monitoring + خطة ترقية KVM 4.
- **Calculator:** المعادلات يملكها الـ business في config/DB، مش في الكود.
- **الجدول مشدود (10 أسابيع):** الـ mock adapter يفصل الفرونت عن الباك، فالفريقان يشتغلوا بالتوازي.
