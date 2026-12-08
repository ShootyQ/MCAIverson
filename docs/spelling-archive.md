# Spelling archive

Source: the user-supplied **HW Cover sheet 26-27.pdf**, 34 pages. Only spelling lists were imported. The PDF itself is not published.

`src/spellingLists.ts` is the canonical catalog for current and archived Blue/Red lists. Each record retains source page numbers, separate regular/bonus words, and a stable list ID. Current Week 15 and November 30 spelling lists in `src/data.ts` use the same catalog entries, avoiding conflicting copies.

## Transcription decisions

- 15 entries: seven dated lists (December 7, November 30, November 16, November 9, November 2, October 26, October 19), undated Weeks 1–7, and Week 8's explicit “no spelling words” entry.
- Dates label the dated lists because printed week numbers conflict: November 30 is printed “Week 1,” and November 2 and November 9 both say “Week 12.” No replacement week numbers were inferred.
- The duplicated Week 8 sheets (pages 19–20) become one no-words entry. No Week 9 assignment was present, so none was invented.
- November 9 and November 16 use the same words; both assignments are retained. Mixed review deduplicates words case-insensitively.
- “Turrn” on page 18 is corrected to “Turn.” The printed spelling “Repellant” is retained. Capitalization is standardized to initial capitals; practice is case-insensitive.
- Bonus words stay separately labeled and are optional in practice. The extra floating “a” in some extracted pages is not part of a spelling word; the page rendering confirms this.

## Student experience

Open `/spelling` from **Review past spelling lists** on the weekly spelling card or from Learn & Play. Choose a group and week, search the archive, or mix past weeks into a 10-word round. Mixed rounds exclude the current assignment and never repeat the same word within a round. The current assignment is defined by `weeks[0].id`.

Practice uses look/cover/spell, optional browser speech when supported, correct-answer feedback, and retrying missed/revealed words. Revealing a word excludes it from the unassisted score. The archive does not fabricate lists for missing weeks or start practice for empty lists. These review-round results are immediate practice feedback, not Firebase student/teacher records.

To add a future week's words, add a catalog entry and reference its `groups` from the weekly content. Keep historical IDs stable. Only add dates or week numbers that are actually supplied.
