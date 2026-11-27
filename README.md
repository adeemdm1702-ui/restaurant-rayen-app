# مطعم ريان – Restaurant Rayen (سيدي إبراهيم، عنابة) — تطبيق ويب تقدمي (PWA)

نسخة كاملة ومستقلة قابلة للتثبيت كتطبيق على هواتف Android (PWA) وجاهزة للنشر خارج Google AI Studio، تتضمن الموقع العربي الكامل (RTL)، أيقونة تطبيق احترافية، شاشة افتتاحية (Splash Screen)، زر تثبيت التطبيق (`Install App`)، قائمة الطعام، سلة المشتريات والطلب المباشر دون حساب، تتبع الطلبات الفوري عبر الإنترنت (دون تخزين بيانات الطلبات الحساسة في Cache)، تقييمات العملاء، ولوحة تحكم المدير المخفية المتصلة بـ Firebase Firestore وFirebase Authentication.

---

## 1. التشغيل المحلي (على جهازك)

المتطلبات: تثبيت **Node.js 20+**

```bash
npm install
npm run dev
```

سيعمل الموقع محلياً على: `http://localhost:3000`

لبناء نسخة الإنتاج الجاهزة للرفع (`dist/`):

```bash
npm run build
```

---

## 2. طرق النشر خارج Google AI Studio

### الخيار الأول: النشر المباشر على Cloudflare Pages (بدون أوامر برمجية أو Wrangler)
1. افتح لوحة **Cloudflare Dashboard** ← **Workers & Pages** ← **Create** ← **Pages** ← **Upload assets (Direct Upload)**.
2. اكتب اسم المشروع (مثلاً `restaurant-rayen`) واضغط **Create project**.
3. اسحب مجلد **`dist/`** (أو ارفع ملف **`restaurant-rayen-cloudflare-dist.zip`** مباشرة) ثم اضغط **Deploy site**.
4. يتضمّن مجلد `dist/` تلقائياً ملفّي `_redirects` (لتوجيه الصفحات) و`_headers` (لضبط الـ PWA وService Worker وتسجيل دخول Google).

### الخيار الثاني: النشر عبر Vercel (مُوصى به عند الربط مع GitHub)
1. ارفع مجلد المشروع إلى مستودع GitHub أو استخدم أداة `vercel` من الطرفية:
   ```bash
   npx vercel --prod
   ```
2. يتعرّف Vercel تلقائياً على ملف `vercel.json` ويبني المشروع مباشرة مع شهادة SSL.

### الخيار الثالث: النشر عبر Netlify
1. نفّذ `npm run build` ثم اسحب مجلد `dist` إلى [Netlify Drop](https://app.netlify.com/drop)، أو اربط مستودع GitHub مباشرة (ملف `netlify.toml` مضبوط مسبقاً).

### الخيار الرابع: النشر عبر Firebase Hosting
1. ثبّت أدوات Firebase وسجّل الدخول:
   ```bash
   npm install -g firebase-tools
   firebase login
   ```
2. ابنِ المشروع ثم انشره (ملفات `firebase.json` و `.firebaserc` مضبوطة مسبقاً):
   ```bash
   npm run build
   firebase deploy
   ```

---

## 3. خطوة ضرورية بعد النشر على دومين خارجي (لتسجيل دخول المدير)

لكي يعمل زر تسجيل دخول المدير بحساب Google على رابطك الخارجي الجديد:

1. افتح **Firebase Console** واختر مشروعك (`ringed-calling-tf900`).
2. انتقل إلى: **Authentication → Settings → Authorized domains**.
3. اضغط **Add domain** وأضف اسم نطاقك الجديد (مثل `restaurant-rayen.vercel.app` أو `restaurantrayen.dz`).

> ملاحظة: بيانات قاعدة البيانات (`firebase-applet-config.json`) وقواعد الأمان (`firestore.rules`) مضمّنة ومرتبطة مباشرة بقاعدة البيانات الحالية. لنشر أي تعديل مستقبلي على قواعد الحماية:
> ```bash
> firebase deploy --only firestore:rules
> ```

---

## 4. الدخول السري إلى لوحة التحكم

خانات دخول المدير وإضافة الأطباق مخفية تماماً عن الزبائن. للدخول كمدير:
- افتح الرابط المنتهي بـ `#admin` (أو `/admin` أو `?admin`)، **أو**
- اضغط **5 مرات متتالية** على سطر حقوق النشر أسفل الصفحة، **أو**
- اضغط `Ctrl + Shift + A` من لوحة المفاتيح.

ثم سجّل الدخول بحساب Google المعتمد للمدير (`adeemdm1702@gmail.com`).
