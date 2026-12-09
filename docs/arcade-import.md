# Multiplication arcade integration

Imported from [ShootyQ/Multi](https://github.com/ShootyQ/Multi) at commit `c54a7869417a1565f927ae18bfa361d5c5ba73a5`. The source repository is unchanged.

The `public/arcade` copy retains Earth Defense, Fact Racers, Multiplication Farm (including mastery and timed trials), Number Pinball, scene artwork, and game preferences. The classroom picker shows only the four playable games.

Classroom changes: defer game startup until a signed-in student's saved state is loaded; replace the iframe's storage with a profile-scoped memory adapter; send game snapshots and explicit end-of-game results to the parent; replace the upstream hub with a React classroom picker and progress report. Games use a single viewport play area with classroom navigation, fonts, and cream/green controls. The page is locked during play, so there is no nested document scrolling. Back to games pauses the engine, returns focus to its launch button, and keeps the current game session available. Large paused-game dialogs can scroll independently when needed. The parent validates message origin and frame identity, validates payloads, and binds writes to Firebase's current UID. Scores remain client-submitted practice results, not cheat-proof assessments.

## Firebase setup required once

The existing production database denies all access. Website deployment cannot change that without Firebase administrator credentials, which are not available in this workspace.

1. Sign in to **Teacher** with `andrewpcarlson85@gmail.com` or `jiverson@minnetonkachristian.com`.
2. Expand **Database setup: publish classroom access rules** and click **Copy rules**.
3. Open [Firebase → Firestore → Rules](https://console.firebase.google.com/project/mcaiverson/firestore/rules), replace the editor contents with the copied rules, and click **Publish**. They are also saved in the repository's `firestore.rules`.
4. Return to Teacher, click **Refresh profiles**, then create a username and password for each student. Use pseudonymous usernames rather than full names.
5. Students open **Math Arcade** and sign in. The synthetic email used internally has no inbox; students enter only their username. There is no public enrollment flow. An Auth account without a teacher-created active player record cannot access saves or scores.

A Firebase administrator with a local CLI login can alternatively run `firebase deploy --only firestore:rules --project mcaiverson` from this repository.

## Data and access

- `players/{uid}`: immutable username, active membership, creation timestamp. Only the approved, verified Google teacher can create memberships or deactivate them. Students can read only their own membership.
- `usernames/{username}`: uniqueness reservation, readable/writable only by the teacher during account provisioning. A secondary in-memory Firebase Auth app creates student credentials without signing out the teacher. If membership creation fails, the newly created Auth account is deleted; rollback failures are reported explicitly.
- `players/{uid}/arcade/state`: complete game storage snapshot with a monotonically increasing revision. Only the active owner can write; teacher can inspect. Concurrent device conflicts fail rather than overwrite newer saves. Failed writes retain a UID-specific browser backup for retry.
- `scores/{uid_game_board}`: each student's best value per game and selected-table board. Readable only by active classmates or teacher, writable only by its owner. Names cannot be spoofed. Scores can improve but cannot be lowered. Ties share a rank.

Earth Defense and Pinball use points; Fact Racers uses correct answers from a finished race; Farm uses mastered facts; Timed Trials uses fastest completed 30-fact time. Boards stay separate by game and tables. Deactivating a student blocks future saves and scoreboard reads; prior pseudonymous bests remain in class history. Farm resets do not remove personal bests.

Firestore rules reject public access, self-enrollment, cross-student reads/writes, invalid scores, and changes to another student's identity. The allowlist in teacher UI is complemented by token-based teacher checks in Firestore rules. Other database paths remain deny-all.

## Boundaries

Verse and weekly spelling checkoffs and fictional weekly profiles stay a demo. They are not silently uploaded to student accounts. Arcade state, personal bests, and the separate un-homework records are live features once their rules are published. Anonymous local progress from Multi is not imported or attributed to any child. Real student names, passwords, and emails are never placed in scoreboard documents. There are no Cloud Functions, Storage uploads, Analytics events, or Blaze-only dependencies.

## Checks

- `npm test`: username mapping, score bounds/ranking, snapshot bounds, and existing unit tests.
- `npm run test:e2e`: games, profile switching, saved mastery, scoreboard submissions/retries, teacher roster, mobile layouts, and existing browser checks. Firebase adapter boundaries are mocked; the imported game code runs unchanged except for the documented integration hooks.
- `npm run test:rules`: real Firestore emulator checks for authorization and document validation; uses only project `demo-mcaiverson`, never the production database. Requires Java 21+.
