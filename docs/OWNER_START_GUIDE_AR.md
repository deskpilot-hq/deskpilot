# دليل المالك لإطلاق مشروع DeskPilot من الصفر ($0)

أهلاً بيك في مشروع **DeskPilot**! الموقع بالكامل متبرمج وجاهز، والردود الذكية، وأداة اختيار المنتجات، والـ 12 منتج أمازون، والـ 8 أدوات AI، والـ 5 مقالات SEO، وحزمة السوشيال ميديا كلهم جاهزين.

دورك دلوقتي في **خطوات شخصية بسيطة** (لأن الحسابات والضرائب واستلام الدولارات لازم تكون باسمك الشخصي)، وأول ما تديني الروابط والأكواد، أنا بحدث الموقع كله بأمر واحد!

---

## الخطوة 1: حساب GitHub ورفع الموقع مجاناً 100% (GitHub Pages)
1. افتح [github.com](https://github.com) واعمل حساب مجاني (يفضل اسم احترافي بالانجليزي).
2. اعمل Repository جديد باسم **`deskpilot`** وخليه **Public**.
3. من داخل مجلد المشروع على جهازك (`C:\Users\redas\.gemini\antigravity\scratch\deskpilot`) نفّذ:
   ```powershell
   git add .
   git commit -m "Launch DeskPilot v1"
   git remote add origin https://github.com/YOUR-GITHUB-USERNAME/deskpilot.git
   git push -u origin main
   ```
4. على صفحة الـ Repo في GitHub: ادخل **Settings -> Pages** وتحت **Source** اختار **GitHub Actions**.
5. في خلال دقيقة واحدة، ملف `.github/workflows/deploy.yml` اللي جهزتهولك هيبني الموقع ويرفعه أوتوماتيك على:
   `https://YOUR-GITHUB-USERNAME.github.io/deskpilot/`

---

## الخطوة 2: حساب Payoneer لاستلام الأرباح بالدولار
1. سجل مجاناً على [payoneer.com](https://www.payoneer.com) ببياناتك الحقيقية وباسبورك أو بطاقتك الشخصية.
2. بعد التفعيل، افتح قسم **Receiving Accounts** عشان يكون عندك حساب بنكي أمريكي (USD) وحساب أوروبي تستلم عليهم عمولات Amazon Associates وبرامج الـ SaaS، وتقدر تسحبهم لحسابك البنكي المحلي في أي وقت.

---

## الخطوة 3: التسجيل الفوري في برامج العمولة المتكررة (SaaS — تقبل فوراً بدون ترافيك!)
البرامج دي هي اللي هتوصلنا لأرباح أسرع لأن عمولتها بين **20% و 50% متكررة شهرياً** وكثير منها بيقبل بدون شروط زيارات:
1. **Writesonic** (30% مدى الحياة) — ابحث عن `Writesonic Affiliate Program` وسجل رابط موقعك الجديد.
2. **CustomGPT.ai** (20% متكررة) — سجل في `customgpt.ai/affiliate`.
3. **ElevenLabs** (22% متكررة) — سجل عبر PartnerStack من صفحة `elevenlabs.io/affiliates`.
4. **beehiiv** (50% لمدة سنة + استضافة النشرة البريدية مجاناً!) — اعمل حساب مجاني على `beehiiv.com` وسجل في برنامج الشركاء بتاعهم.
5. **Descript** و **Make.com** و **NordVPN** و **Notion** — سجل في برامجهم أول ما الموقع يشتغل على GitHub Pages.

> أول ما يطلعلك رابط إحالة خاص بيك (Referral Link) لأي أداة، احتفظ بيه عشان ندخله في الخطوة 5.

---

## الخطوة 4: التسجيل في Amazon Associates (بالطريقة الصح عشان متترفضش)
**مهم جداً:** متقدمش على Amazon Associates غير بعد ما ترفع الموقع على GitHub Pages في الخطوة 1 عشان يكون عندهم رابط شغال يراجعوه.
1. ادخل على [affiliate-program.amazon.com](https://affiliate-program.amazon.com) وسجل بحساب أمازون.
2. حط رابط موقعك: `https://YOUR-GITHUB-USERNAME.github.io/deskpilot/`.
3. في خانة اختيار Store ID اختار اسم قريب من المشروع مثل `deskpilot-20`.
4. ربط الدفع: اختار **Direct Deposit** وحط بيانات حساب Payoneer الأمريكي (USD) اللي عملته في الخطوة 2.
5. **قاعدة الـ 180 يوم:** أمازون بيديك قبول مبدئي، ولازم تحقق **3 مبيعات مؤهلة خلال 180 يوم** عشان المراجعة النهائية تتقبل وتفضل مستمر. (وده هنحققه بالخطة في الخطوة 7).

---

## الخطوة 5: أمر واحد بس يحدّث كل روابطك وأكوادك في الموقع بالكامل!
أول ما تبعتلي كود أمازون وروابط الـ SaaS (أو تشغّل السكريبت بنفسك)، أمر واحد بيحدّث الـ 39 صفحة كلها فوراً:
```powershell
node scripts/update-affiliates.mjs --amazon-tag=YOUR_TAG --base-url=https://YOUR_USER.github.io/deskpilot --saas=elevenlabs=YOUR_LINK --saas=writesonic=YOUR_LINK
```
وبعدها نعمل `git add . ; git commit -m "Update affiliate tags" ; git push` والموقع يتحدث لايف في ثواني.

---

## الخطوة 6: تفعيل استلام رسائل التواصل والنشرة البريدية مجاناً
- **نموذج التواصل والطلبات الخاصة:** اعمل حساب مجاني على [formspree.io](https://formspree.io) (بيدي 50 رسالة شهرية مجاناً) وخد رابط الـ Endpoint وحطه بـ `--form-endpoint=https://formspree.io/f/xxxx` — كده أي رسالة يبعتها زائر توصلك على إيميلك فوراً.
- **النشرة البريدية:** استخدم حساب `beehiiv` المجاني (حتى 2,500 مشترك مجاناً)، والـ 3 إيميلات الترحيبية الأوتوماتيكية جاهزين عندك في `marketing/email-welcome-sequence.md`.

---

## الخطوة 7: تشغيل محرك الترافيك المجاني (Pinterest + YouTube Shorts)
متستناش جوجل شهور! كل المحتوى الأولي اتجهزلك فعلاً في مجلد `marketing/`:
1. افتح حساب **Pinterest Business** مجاني، وارفع الـ 10 Pins الجاهزين في `marketing/pinterest-pins.md` (pin كل يومين، وكل Pin مربوط بصفحة على موقعك مش برابط أمازون مباشر).
2. افتح قناة **YouTube** إنجليزية (أو Shorts)، وسجل/ارفع الـ 5 فيديوهات الجاهزين في `marketing/youtube-shorts-scripts.md` (تقدر تعمل صوتهم بالانجليزي مجاناً بـ ElevenLabs أو Gemini TTS!) وحط رابط `https://YOUR-USER.github.io/deskpilot/links/` في أول تعليق مثبت.
