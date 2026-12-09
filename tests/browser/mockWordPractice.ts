import type { Page } from "@playwright/test";
export async function mockWordPractice(page: Page) {
  await page.route("**/src/wordPracticeService.ts*", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `
  export async function saveWordAttempt(uid,id,attempt){
    const user=JSON.parse(sessionStorage.getItem('mock-student')||'null');
    if(user?.uid!==uid)throw Error('Your account changed.');
    if(localStorage.getItem('mock-wordFail'))throw Error('Could not save this word.');
    const rows=JSON.parse(localStorage.getItem('mock-words:'+uid)||'[]');
    if(!rows.some(r=>r.id===id))rows.push({...attempt,id,updatedAt:'2026-12-09T18:00:00Z'});
    localStorage.setItem('mock-words:'+uid,JSON.stringify(rows));
  }
  export async function loadWordAttempts(uid){return JSON.parse(localStorage.getItem('mock-words:'+uid)||'[]').reverse();}
  export function wordPracticeError(error){return error.message||'Could not save this word.';}
  `,
    }),
  );
}
