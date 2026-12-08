# Mrs. Iverson’s Classroom Clubhouse

A mobile-friendly React + TypeScript classroom demo for Minnetonka Christian Academy, grades 3–4.

## Run locally

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. For Cloud, use the configured port-3000 HTTP preview.

```sh
npm run build
npm test
npm run test:e2e
```

Browser checks use `/usr/bin/chromium` by default in this environment. Set `CHROMIUM_PATH` to your installed Chromium/Chrome executable on other computers.

## Weekly updates through Codex

Ask Codex to add a new entry to `src/data.ts` using the supplied verse (including reference and translation), spelling lists for grades 3 and 4, exactly five optional un-homework activities, and reminders. Keep existing week IDs and activity IDs stable. Newest weeks go first. The first entry is the default week. Existing material is sample content, not an actual teacher assignment. Verse quotations in the demo use KJV.

Routes: `/` (weekly hub), `/learn`, `/progress`, `/families`, `/teacher`. Production hosting must serve `index.html` for unknown routes so direct page links work.

## Demo data and future Firebase

All student profiles are fictional. Progress is stored only in browser localStorage, independently per student and week. Profile selection is not authentication. `/teacher` is a public demo, not a private area. Reset clears all demo profiles and weeks on this browser. External resource visits never count as completed practice.

`src/progress.ts` defines the progress service boundary. A later Firebase adapter can replace demo storage after selecting a project and adding authentication, student/teacher authorization, and server-enforced access rules. Do not put real student data into the demo. Firebase and production deployment are intentionally not configured yet.

The existing school resource URLs were preserved from Mrs. Iverson’s Google Site. School calendar and handbook PDFs may require yearly updates. Google Fonts supplies DM Sans and Lora; local sans-serif and serif fallbacks remain available.

## GitHub Pages deployment

Pushing `main` runs `.github/workflows/deploy.yml`: install, unit tests, production build, artifact upload, and GitHub Pages deployment. Pages must use **GitHub Actions** as its source. The build sets Vite's base to `/MCAIverson/`; router and illustration paths follow that base. `public/404.html` redirects direct page requests to the app entry, where the original route is restored. If renaming this repository, update the base in that fallback page too.

The published site contains only demo profiles and sample content. No Firebase credentials or real student records are included.
