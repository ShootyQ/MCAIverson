import type { Page } from "@playwright/test";
export async function mockAssignments(page: Page) {
  await page.route("**/src/assignmentService.ts*", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `
 const key=uid=>'mock-assignments:'+uid;
 export async function loadAssignments(uid){if(localStorage.getItem('mock-assignmentDeny'))throw Error('Assignment access is not ready.');return JSON.parse(localStorage.getItem(key(uid))||'[]');}
 export async function createAssignment(uids,draft){const id=crypto.randomUUID();for(const uid of uids){const rows=await loadAssignments(uid);rows.unshift({assignment:{...draft,id,createdAt:'2026-12-09T20:00:00Z'},progress:{count:0,updatedAt:null}});localStorage.setItem(key(uid),JSON.stringify(rows));}return id;}
 export async function updateAssignment(recipients,id,patch){for(const uid of typeof recipients==='string'?[recipients]:recipients){const rows=await loadAssignments(uid);Object.assign(rows.find(r=>r.assignment.id===id).assignment,patch);localStorage.setItem(key(uid),JSON.stringify(rows));}}
 export async function creditAssignment(uid,id,eventId){if(JSON.parse(sessionStorage.getItem('mock-student')||'null')?.uid!==uid)throw Error('Your account changed.');if(localStorage.getItem('mock-creditFail'))throw Error('Could not sync credit.');const rows=await loadAssignments(uid);const row=rows.find(r=>r.assignment.id===id);if(!row||row.assignment.archived)throw Error('This assignment is no longer active.');const events=JSON.parse(localStorage.getItem('mock-creditEvents:'+uid)||'[]');if(!events.includes(eventId)){row.progress.count++;row.progress.updatedAt='2026-12-09T20:30:00Z';events.push(eventId);localStorage.setItem('mock-creditEvents:'+uid,JSON.stringify(events));localStorage.setItem(key(uid),JSON.stringify(rows));}}
 export function assignmentError(error){return error.message||'Could not load assignments.';}
 `,
    }),
  );
}
