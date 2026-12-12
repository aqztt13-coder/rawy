# نشر راوي على Cloudflare Workers

## النشر التلقائي

المستودع مرتبط بمشروع Cloudflare Worker التالي:

- Worker name: `rawi-story-audio-studio`
- Production branch: `main`
- Root directory: `/`
- Build command: `bun run build`
- Deploy command: `npx --yes wrangler@4.170.0 deploy`

عند دفع تغيير إلى الفرع `main`، يقوم Cloudflare Workers Builds ببناء المشروع ثم نشر Worker وملفات الواجهة الموجودة في `dist/`.

## فصل خادم التطوير عن Cloudflare Worker

- يستخدم `server.ts` و`src/server/app.ts` مع Express للتطوير المحلي.
- يستخدم `worker/index.ts` واجهات Cloudflare الأصلية `Request` و`Response` لمسارات API؛ لا يستورد Express أو body-parser أو raw-body.
- مسارات API المدعومة: `/api/health` و`/api/stories/generate` و`/api/stories/format-dialogue` و`/api/tts/story`.
- يظل بناء الواجهة منفصلاً في Vite إلى `dist/`، ويحوّل Wrangler طلبات `/api/*` إلى Worker.

## المتغيرات السرية

أضف `GEMINI_API_KEY` في Cloudflare Worker من:

`Settings → Variables and Secrets → Secrets`

لا تحفظ مفتاح Gemini داخل Git أو ملفات الواجهة أو GitHub Actions.

## التحقق

- فحص الخدمة: `/api/health`
- يجب أن يعيد المسار JSON يحتوي `ok: true`.
- سجلات البناء والنشر متاحة من تبويب Deployments ثم View Build History.

## البناء في GitHub Actions

ملف `.github/workflows/validate-cloudflare.yml` يشغّل بناء الواجهة وفحص تجميع Worker باستخدام Wrangler dry-run. هذا الفحص لا ينشر إلى الإنتاج؛ النشر الفعلي يتولاه Cloudflare Workers Builds.
