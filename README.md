<div align="center" dir="rtl">

<img src="icon.png" alt="شعار عرش الحصون" width="120" />

# عرش الحصون — قارة الـ 10,000 قلعة

**الإصدار:** `v4.1.0 Online` (`versionCode: 28`)  
لعبة استراتيجية ثلاثية الأبعاد بطابع كرتوني متماسك (Cel-Shaded / 3D Cartoon) بالوقت الفعلي وباللغة العربية (RTL)، مبنية باستخدام Three.js وتعمل مباشرة على المتصفح أو كتطبيق أندرويد، مع **خادم أونلاين حي** للعب الجماعي الحقيقي.

[**تحميل ملف APK (الإصدار v4.1.0)**](https://github.com/jlad650-bot/arsh-al-husooun/releases/tag/v4.1.0) • [**رابط الويب (GitHub Pages)**](https://jlad650-bot.github.io/arsh-al-husooun/) • [**سياسة الخصوصية**](https://github.com/jlad650-bot/arsh-al-husooun/blob/main/PRIVACY.md) • [**الخادم الحي**](https://arsh-al-husooun-online.arsh-al-husooun.workers.dev/)

</div>

---

## نظرة عامة

في **عرش الحصون** تقود **مملكة العز** لبسط السيطرة على **خريطة عالم حقيقية** تضم **10,000 قلعة**، و**16 نهراً**، و**20 مجموعة جبلية متفرقة**، و**4,702 شجرة**، و**86 جسراً** تربط القارات وتعبر البحار والأنهار، في مواجهة لاعبين حقيقيين عبر الإنترنت.

## الجديد في الإصدار v4.1.0 Online
- **ترقية جرافيك كرتونية شاملة:** خريطة تضاريس مخبوزة بدقة 3072px، رمال ذهبية غنية الحبيبات، نخيل متهدل بجذوع مجزأة، صخور دافئة الأوجه، خرائط Bump على الحجر والأسقف، قلاع بعيدة بأسقف مخروطية، وإضاءة Toon أكثر سطوعاً مع إعدادات Low/Medium/High/Ultra.
- **شخصية القائد والعتاد** بإضاءة كرتونية أقوى وبقاء كل القدرات والقتال كما هي.

## الجديد في الإصدار v4.0.0 Online

- **خادم Cloudflare حي ومباشر:** تعمل اللعبة الآن على خادم حي على الرابط: https://arsh-al-husooun-online.arsh-al-husooun.workers.dev/ (Cloudflare Workers + Durable Objects + D1).
- **دخول كضيف + JWT:** تسجيل دخول فوري كضيف مع رمز جلسة JWT، دون حسابات إجبارية.
- **عالم ودردشة عبر WebSocket بالوقت الفعلي:** مزامنة حية للعالم والدردشة عبر اتصالات WebSocket.
- **دردشة عامة ودردشة نقابة حية مع إبلاغ وحظر:** قناة عالمية (`العالم`) وقناة نقابة (`النقابة`) مع أدوات إبلاغ وحظر المستخدمين.
- **نقابات وترتيب وموسم حقيقيون:** نقابات للاعبين حقيقيين، ولوحة ترتيب، وموسم مدته 30 يوماً.
- **حفظ دائم وموثوق (`Durable Persistence`):** تخزين دائم عبر `DO SQLite + D1` على الخادم.
- **رسوميات كرتونية ثلاثية الأبعاد متماسكة** عبر العالم والطبيعة والقلاع والجسور والسماء والمياه والشلالات، مع **86 جسراً** و**4,702 شجرة**.
- **سياسة خصوصية محدّثة** (`PRIVACY.md`) تشمل التخزين على Cloudflare Workers/D1 والدردشة الحية والإبلاغ/الحظر وخط Google Fonts.

## لقطات من الإصدار v4.0.0 Online

<div align="center">

| العالم الأونلاين الحي | الدردشة العالمية |
| :---: | :---: |
| ![العالم الأونلاين v4.0.0](screenshots/Arsh-Al-Husooun-v400-online-world.png) | ![الدردشة العالمية v4.0.0](screenshots/Arsh-Al-Husooun-v400-chat-global.png) |

| دردشة النقابة | لوحة الترتيب |
| :---: | :---: |
| ![دردشة النقابة v4.0.0](screenshots/Arsh-Al-Husooun-v400-chat-guild.png) | ![لوحة الترتيب v4.0.0](screenshots/Arsh-Al-Husooun-v400-leaderboard.png) |

</div>

## الخادم الأونلاين (`online-server/`)

تحتوي الحزمة داخل مجلد [`online-server/`](online-server/) على نواة الخادم السحابي الموثوق للعب الجماعي الحقيقي المبنية باستخدام **Cloudflare Workers + Durable Objects + D1 (SQLite) + WebSockets**:

- **وثيقة المعمارية الكاملة ومكافحة الغش:** [`online-server/ARCHITECTURE-AR.md`](https://github.com/jlad650-bot/arsh-al-husooun/blob/main/online-server/ARCHITECTURE-AR.md)
- **مخطط قاعدة البيانات (D1 / SQLite):** [`online-server/schema.sql`](https://github.com/jlad650-bot/arsh-al-husooun/blob/main/online-server/schema.sql)
- **قالب الإعداد (خالي من الأسرار):** `online-server/wrangler.toml`
- **الشيفرة والاختبارات:** `online-server/src/*.js` و`online-server/tests/verify-online.mjs`

## التشغيل عبر الويب (GitHub Pages)

ملفات اللعبة الـ 13 موجودة في جذر المستودع مباشرة وجاهزة للنشر عبر الرابط الدائم:

- **رابط GitHub Pages:** https://jlad650-bot.github.io/arsh-al-husooun/

> **ملاحظة:** إذا لم يعمل الرابط بعد، فعّل GitHub Pages من إعدادات المستودع (`Settings` ← `Pages` ← **Deploy from a branch** ← الفرع **`main`** والمجلد **`/ (root)`** ← **Save**).

### التشغيل محلياً

لا تتطلب اللعبة أي خطوة بناء (No Build Step). شغّل خادماً محلياً من جذر المستودع:

```bash
python3 -m http.server 8000
```

ثم افتح المتصفح على: `http://localhost:8000`

## تثبيت نسخة الأندرويد (APK)

يتوفر ملف APK الموقّع للإصدار `v4.0.0` (`versionCode: 27`) ضمن مرفقات الإصدار:

- **صفحة الإصدار:** [Release v4.0.0](https://github.com/jlad650-bot/arsh-al-husooun/releases/tag/v4.1.0)
- **التحميل المباشر:** [Arsh-Al-Husooun.apk](https://github.com/jlad650-bot/arsh-al-husooun/releases/download/v4.0.0/Arsh-Al-Husooun.apk)
- **الحجم:** `1,681,493` بايت (~1.60 ميجابايت)
- **بصمة SHA-256:** `87c7a7c5f434218e4d4735f7c935c98a8bbb27f9a76147403a62f3c200b01771`

**خطوات التثبيت:**
1. حمّل ملف `Arsh-Al-Husooun.apk` على جهاز أندرويد.
2. افتح الملف وفعّل خيار السماح بالتثبيت من مصادر غير معروفة عند الطلب.
3. أكمل التثبيت وشغّل لعبة **عرش الحصون**.

## هيكل الملفات

```text
.
├── index.html       # واجهة اللعبة الرئيسية وعناصر التحكم العربية (RTL)
├── style.css        # التنسيقات وتصميم الواجهة الكرتونية المتجاوبة
├── game.js          # محرك اللعب بالوقت الفعلي والرسوميات والنقابات والترتيب والموسم
├── online.js        # عميل الأونلاين (دخول الضيف + JWT + WebSocket عالم/دردشة)
├── continent.js     # خريطة العالم الحقيقية والـ 16 نهراً وتضييق الأطلسي والـ 86 جسراً
├── world.js         # بناء العالم الكرتوني والـ 4,702 شجرة والشلالات ونظام المستويات (LOD)
├── systems.js       # العتاد والأطقم وجواهر التطوير (40%) وشجرة المهارات ومظاهر القلاع
├── textures.js      # توليد الخامات والتظليل الكرتوني والمؤثرات البصرية
├── audio.js         # المؤثرات الصوتية المدمجة
├── hero3d.js        # القائد الكرتوني ثلاثي الأبعاد المُعاد تصميمه
├── icon.png         # أيقونة القلعة الذهبية
├── intro-bg.jpg     # خلفية شاشة البداية السينمائية
├── three.min.js     # مكتبة Three.js
├── screenshots/     # لقطات شاشة الإصدارات v3.4.0 و v3.5.0 و v3.19.0 و v4.0.0
├── PRIVACY.md       # سياسة خصوصية تطبيق عرش الحصون (محدثة للخادم والدردشة الحية)
├── online-server/   # حزمة الخادم السحابي (Cloudflare Workers + DO + D1 + WebSockets)
├── .gitignore
└── README.md
```
