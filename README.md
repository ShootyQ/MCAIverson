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

Ask Codex to add a new entry to `src/data.ts` using the supplied verse (including reference and translation), Blue and Red spelling group lists, exactly five optional un-homework activities, and reminders. Keep existing week IDs and activity IDs stable. Newest weeks go first. The first entry is the default week. Week 15 (December 7–11, 2026) is transcribed from the supplied classroom handouts. Earlier weeks remain sample content. Do not infer a spelling-group-to-grade mapping; the Blue and Red groups are independent from grade filters. Preserve verse wording and only label its translation when supplied.

Routes: `/` (weekly hub), `/learn`, `/progress`, `/families`, `/teacher`. Production hosting must serve `index.html` for unknown routes so direct page links work.

## Demo data and future Firebase

The weekly learning profiles (Robin, River, and Sage) are fictional. Their weekly progress is stored only in browser localStorage, independently per student and week. The multiplication arcade uses separate, teacher-created Firebase accounts. Profile selection is not authentication. `/teacher` requires an approved Google sign-in. Its weekly progress example is fictional; its arcade roster and scoreboard use Firebase once the classroom rules are published. Reset clears all demo profiles and weeks on this browser. External resource visits never count as completed practice.

`src/progress.ts` defines the progress service boundary. A later Firebase adapter can replace demo storage after selecting a project and adding authentication, student/teacher authorization, and server-enforced access rules. Do not put real student data into the demo. The Firebase SDK is configured for `mcaiverson` in `src/firebase.ts`. GitHub Pages deployment is configured; Google teacher sign-in is enabled; live student arcade access is implemented and requires publishing the classroom Firestore rules.

The existing school resource URLs were preserved from Mrs. Iverson’s Google Site. School calendar and handbook PDFs may require yearly updates. Google Fonts supplies DM Sans and Lora; local sans-serif and serif fallbacks remain available.

## GitHub Pages deployment

Pushing `main` runs `.github/workflows/deploy.yml`: install, unit tests, production build, artifact upload, and GitHub Pages deployment. Pages must use **GitHub Actions** as its source. The build sets Vite's base to `/MCAIverson/`; router and illustration paths follow that base. `public/404.html` redirects direct page requests to the app entry, where the original route is restored. If renaming this repository, update the base in that fallback page too.

The site includes actual classroom materials, teacher-created student profiles, and separately labeled demo examples. Only public Firebase web configuration is included; no server credentials or real student records are included.

## Firebase project setup

The web app initializes the `mcaiverson` Firebase app. Authentication and Firestore SDK helpers are loaded only when requested; the demo continues to use local browser storage and never uploads fictional progress. Analytics is not initialized.

First-time setup for live student access:

1. In the Firebase console, open **Authentication → Get started** and enable the chosen sign-in provider. Google sign-in is a straightforward option for school-managed Google accounts, if students have them.
2. Add `shootyq.github.io` to **Authentication → Settings → Authorized domains**. Authorize development/preview domains separately as needed.
3. Create a Cloud Firestore database in production mode. Keep it closed until authenticated student membership and teacher access rules are implemented and tested. A web configuration alone does not establish authorization.
4. Publish the supplied classroom Firestore rules, then create student profiles in the Teacher area. Math games and un-homework use these authenticated profiles.

These services can start on Spark. The declared Storage bucket does not initialize Storage or enable uploads. No Cloud Functions or other Blaze-only services are added.

## Teacher Google sign-in

Open **Teacher** in the main navigation or **Teacher sign-in** in the footer. `jiverson@minnetonkachristian.com` and `andrewpcarlson85@gmail.com` are approved accounts in `src/teacherPolicy.ts` and `firestore.rules`. Publish the updated rules to grant both accounts database permissions. Access requires a verified Google identity. No password is stored by the application. Firebase creates the Auth user on the first successful Google sign-in; the allowlist does not pre-create a user.

The teacher view stays hidden until the Firebase auth observer resolves. Unapproved accounts see an access message and a sign-out button. Sessions use browser-session persistence so a shared computer does not retain the login after its browser session ends. Google sign-in uses a popup and account picker, including on mobile; allow popups for this site if blocked.

The teacher UI allowlist does not substitute for server-enforced database rules. The supplied and emulator-tested classroom Firestore rules now grant the approved teacher roster access and isolate student arcade records. Publish them in Firebase to activate these features. No Firebase administrator credentials are needed for Google sign-in, and Google Analytics remains off. For the new arcade, `firestore.rules` supplies the server-enforced access checks; publish those rules before provisioning students.

## Week 15 handout update

The current week includes Hebrews 11:29, both spelling groups, all five un-homework choices (including the four missing-factor equations), the paper raffle instructions, nine learning topics, and the December school dates. The handout did not name a Bible translation, so none is displayed. Raffle tickets and grown-up signatures remain on paper; the site does not submit entries or collect signatures.

The current week keeps its existing date ID but uses a separate `progressKey` for the real Week 15 materials, preventing earlier sample practice and completion marks from being attributed to these assignments. Earlier local demo data is preserved. New activities have their own stable IDs.

## Live multiplication arcade

**Math Arcade** (`/arcade`) imports the playable multiplication games from ShootyQ/Multi, adds teacher-created username/password student profiles, per-student cloud game saves, and a signed-in-class scoreboard. The teacher page includes student provisioning, activation controls, scoreboard access, and a copyable Firestore Rules setup panel.

**One-time activation:** publish the repository’s `firestore.rules` in Firebase Console → Firestore → Rules before creating student profiles. The site explicitly reports denied database access until this is done. See [arcade setup and data access](docs/arcade-import.md) for the exact steps, scoring modes, and test commands. Verse and weekly spelling checkoffs remain local demo data; un-homework uses signed-in student records.

## Teacher student results

The Teacher page now leads with a real student results view. Choose a username or open `/teacher/students/{uid}` from **View results** in the roster. Reports read that student’s existing arcade snapshot and personal-best score documents, show save/best-update dates, and break down multiplication progress by table and fact. Search, individual refresh, inactive profiles, empty results, and access-error recovery are included. The fictional weekly progress example is collapsed separately.

Farm mastery (five fast unaided correct answers per fact) and the shared Earth Defense/Fact Racers goal (two independent successful answers) are separate measures. The games do not record complete attempts or play duration, so the report does not invent accuracy percentages or time spent. Personal bests are historical; current farm mastery can decrease after a farm reset.

The pure math reporting adapter lives in `src/studentResults.ts`, separate from student selection, Firebase reads, and report presentation. Later practice modules can add their own reports for the selected student without changing existing math game saves. No new Firestore collections or security rules are required for this teacher view; it uses the existing approved-teacher read permissions.

## Past spelling review and live un-homework

**Spelling review** (`/spelling`) contains the imported Blue/Red archive from **HW Cover sheet 26-27.pdf**, including optional bonus words, week/word search, per-list practice, and mixed past-word rounds. See [source notes and maintenance](docs/spelling-archive.md). Missing assignments are not invented. Review-round feedback is not uploaded to student profiles.

**Un-homework** now uses real student accounts rather than the fictional local demo checkoffs. Students sign in with their classroom username on Math Arcade, return to This Week, and mark or undo choices. The teacher opens **Un-homework completion by student** at the top of the Teacher page to view each student's saved checkmarks by actual assigned week. Choices remain optional, and paper raffle tickets/signatures stay on paper. Anonymous and sample-week marks are disabled.

**Publish the updated `firestore.rules` once to activate un-homework.** The Teacher page's Database setup panel includes the complete copyable rules. The new `players/{uid}/unhomework/{weekId}` records contain the week, up to five unique activity IDs, and a server save timestamp. Only the active student owner can write; the approved teachers can read the class. Other students cannot read or change the record. Transactions preserve distinct choices saved from different devices. Old fictional local completion data is not uploaded.

## Spelling & word play

`/word-play` adds Word Detective (definition matching followed by spelling from memory) and Letter Garden (tappable scrambled letters with meaning clues, audio when supported, and optional spelling hints). Both use Blue/Red groups, current or archived lists, bonus words, and shuffled rounds of up to ten words. Meanings live in `src/wordVocabulary.ts`; unit checks require coverage for every assigned and bonus word. Update this file when adding lists. These are classroom practice activities, not scored assessments.

Guests can practice without an account. Active students save completed word attempts to `players/{uid}/wordPractice/{attemptId}`. Transactional create-once writes make save retries idempotent, and writes verify the current UID. Each record stores the word, game, list, group, spelling/meaning outcomes, hint use, and server timestamp; passwords and student answers are not stored. Students see their own recent history and approved teachers see it in Student results. Reports show the latest 200 attempts, not lifetime mastery. Large dialogs and embedded documents are not used.

**Activate saved word results:** publish the updated `firestore.rules` using Teacher → Database setup → Copy rules, then Firebase → Firestore → Rules → Publish. The website deployment does not publish Firebase rules. Existing math and un-homework rules are retained. New rules allow active students to create their own bounded, immutable spelling attempts and let only that student and approved teachers read them. Failed saves show an explicit retry; leaving without saving does not award cloud progress. Unfinished rounds are not persisted.

## Teacher workspace and assignments

`/teacher` now opens the class overview. Teacher navigation separates Students, Assignments, Learning modules, and Class management. Student routes use `/teacher/students/{uid}/{overview|math|words|unhomework|assignments}`; old student-only URLs still open math details. Switching students preserves the subject and URL filters. Reports share a short-lived cache; Refresh classroom invalidates it. Overview loads at most four students concurrently, retains successful modules when another fails, and labels cumulative math, latest-200 word attempts, and weekly optional choices separately. Setup/account tools and scoreboards live in Class management. Fictional progress profiles are absent from the teacher workspace.

`src/learningModules.ts` declares module capabilities and report keys; `TeacherWorkspace` maps report keys to their components. New modules should use that contract rather than adding another independent roster. No content editor is provided: continue the Codex/GitHub editing workflow.

Assignments are copied to `players/{uid}/assignments/{assignmentId}` for the selected roster at publication time. A whole-class assignment captures current active students; it does not automatically enroll future students. Math assignments freeze selected tables; word assignments freeze up to ten words from the selected list/group/bonus configuration. Published game settings and optional 1–200 participation targets are immutable. Instructions, due date, and archive state can change; duplicate an activity to change its settings. Due dates do not block practice. With no target, attempted practice is labeled Practiced rather than Completed.

Student assignment launches set a visible assignment context. Math attempts emit individual events, including incorrect attempts; spelling credits a completed word challenge. Only the selected assignment session receives credit. Math settings are applied in iframe memory, with assignment table controls locked, and free-practice table preferences are retained. Farm supports assigned table sets independently of its normal table progression. Existing game saves and best scores are unchanged.

Per-student `assignmentProgress/{assignmentId}` counters and immutable assignment event documents are written together in a transaction. Unique event IDs make retries idempotent. A UID-scoped browser outbox retains pending credits, retries on reconnect, and exposes retry/discard actions. These are client-reported practice records, not verified exams. No historical progress is backfilled into assignments. No custom Firestore indexes or Cloud Functions are required.

**Activation:** publish the updated classroom Firestore rules from Class management → Database setup → Copy rules. Website deployment does not publish database rules. Emulator tests verify teacher-only assignment publishing, immutable settings, private recipient reads, bounded progress increments coupled to new events, replay denial, and archived-assignment denial.
