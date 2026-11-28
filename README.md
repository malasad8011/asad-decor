# ASAD DECOR STUDIO AI

برنامج تصميم ديكور داخلي (React + TypeScript + Three.js) يعمل بدون إنترنت، واجهة عربية RTL أفقية، مخصص لـ Galaxy Note 20.
المواصفات الأصلية في `docs/MASTER_PROMPT.md`.

## تشغيل نسخة الويب
```bash
npm install
npm run dev        # تطوير
npm run build      # الإنتاج في dist/
```
يمكنك أيضاً تثبيته كـ PWA من Chrome على الجوال بعد رفع مجلد `dist/` لأي استضافة (GitHub Pages ...).

## إنتاج ملف APK
**الطريقة 1 — GitHub Actions (بدون تثبيت شيء):** ارفع المشروع إلى مستودع GitHub ← تبويب Actions ← "Build Android APK" ← Run workflow.
بعد دقائق تجد في Artifacts الملفين `ASAD-DECOR-STUDIO-debug.apk` (للتثبيت الفوري) و `ASAD-DECOR-STUDIO-release.apk`.
(لتوقيع ثابت للإصدار أضف أسرار المستودع `ANDROID_KEYSTORE_B64` و `ANDROID_KEYSTORE_PASSWORD`.)

**الطريقة 2 — Android Studio:** افتح مجلد `android/` (يتطلب JDK 21 وAndroid SDK 36) ← Build > Build APK.
أو من الطرفية: `npm run apk:debug` ← الملف في `android/app/build/outputs/apk/debug/`.

بعد تغيير الكود نفّذ `npm run cap:sync` لنسخ النسخة الجديدة إلى مشروع أندرويد.

## بنية الكود
```
src/core/    types, units, factory (مولّد العناصر وTV), store (حالة + Undo/Redo + مشاريع), db (IndexedDB), library (الخامات), exporter
src/3d/      build (خزائن/تكسيات/جدار بفتحات)، textures (خامات إجرائية وصور)، sync (تحديث المشهد)، photoCam (معايرة المنظور)، shot (تصدير)
src/ui/      Viewport (تحديد/سحب/أبعاد)، Props، Library، Materials، Dialogs، Assistant
src/ai/      assistant (Gemini + فهم محلي للأوامر بدون إنترنت)
```
المشاريع والخامات والقوالب تُحفظ على الجهاز (IndexedDB) ويمكن نسخها احتياطياً كملف JSON من نافذة المشاريع.
