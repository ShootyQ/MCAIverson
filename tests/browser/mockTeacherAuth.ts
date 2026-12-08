import type { Page } from "@playwright/test";
// Replace only the SDK boundary in browser tests. The deployed app has no
// test-login flag or bypass; production uses Firebase's real auth observer.
export async function mockTeacherAuth(page: Page, email: string, fail = false) {
  await page.route("**/src/teacherAuth.ts*", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `
 let callback;
 let user = JSON.parse(sessionStorage.getItem('mock-teacher') || 'null');
 export function observeTeacherAuth(onUser){callback=onUser;queueMicrotask(()=>onUser(user));return ()=>{callback=null;};}
 export async function signInTeacher(){
   if (${JSON.stringify(fail)}) throw {code:'auth/popup-closed-by-user'};
   user={email:${JSON.stringify(email)},emailVerified:true,providers:['google.com']};
   sessionStorage.setItem('mock-teacher',JSON.stringify(user));callback?.(user);
 }
 export async function signOutTeacher(){user=null;sessionStorage.removeItem('mock-teacher');callback?.(null);}
 export function authErrorMessage(){return 'Sign-in was cancelled. You can try again when you’re ready.';}
 `,
    }),
  );
}
